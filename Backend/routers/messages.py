"""
routers/messages.py  —  OmniChat
GET  /messages/{other_user_id}        — DM history (paginated)
POST /messages/{other_user_id}        — Send DM via REST (fallback if socket fails)
DELETE /messages/{msg_id}             — Soft delete
PATCH  /messages/{msg_id}             — Edit content
POST   /messages/{msg_id}/react       — Add/toggle reaction
GET    /groups                        — All groups for current user
POST   /groups                        — Create group
POST   /groups/{group_id}/join        — Join group
GET    /groups/{group_id}/messages    — Group message history
POST   /groups/{group_id}/messages    — Send group message via REST
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from datetime import datetime
from typing import Optional

from database import get_db
from models import User, Message, Group, GroupMember, Reaction, Notification
from schemas import MessageCreate, MessageUpdate, ReactionCreate
from auth import get_current_user

router = APIRouter(tags=["Messages"])


# ── Helpers ───────────────────────────────────────────────────────

def msg_out(m: Message) -> dict:
    return {
        "msg_id":      m.msg_id,
        "sender_id":   m.sender_id,
        "receiver_id": m.receiver_id,
        "group_id":    m.group_id,
        "content":     m.content if not m.is_deleted else None,
        "msg_type":    m.msg_type,
        "file_url":    m.file_url,
        "reply_to_id": m.reply_to_id,
        "is_edited":   m.is_edited,
        "is_deleted":  m.is_deleted,
        "is_read":     m.is_read,
        "timestamp":   m.timestamp.isoformat(),
        "sender": {
            "user_id":  m.sender.user_id,
            "username": m.sender.username,
            "avatar":   m.sender.avatar or m.sender.profile_pic,
            "is_online":m.sender.is_online,
            "role":     m.sender.role,
        } if m.sender else None,
        "reactions": [
            {"reaction_id": r.reaction_id, "user_id": r.user_id, "emoji": r.emoji}
            for r in (m.reactions or [])
        ],
    }


# ══════════════════════════════════════════════════════════
#  DM MESSAGES
# ══════════════════════════════════════════════════════════

@router.get("/messages/{other_user_id}")
def get_dm_history(
    other_user_id: int,
    page:     int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db:    Session = Depends(get_db),
    me:    User    = Depends(get_current_user),
):
    """Paginated DM history between current user and other_user_id."""
    query = db.query(Message).filter(
        or_(
            and_(Message.sender_id == me.user_id,   Message.receiver_id == other_user_id),
            and_(Message.sender_id == other_user_id, Message.receiver_id == me.user_id),
        ),
        Message.group_id == None,
        ~Message.deleted_for.any(me.user_id),
    ).order_by(Message.timestamp.desc())

    total = query.count()
    msgs  = query.offset((page - 1) * per_page).limit(per_page).all()
    msgs  = list(reversed(msgs))  # chronological order for display

    # Mark as read
    db.query(Message).filter(
        Message.sender_id   == other_user_id,
        Message.receiver_id == me.user_id,
        Message.is_read     == False,
    ).update({"is_read": True})
    db.commit()

    return {
        "messages": [msg_out(m) for m in msgs],
        "total":    total,
        "page":     page,
        "per_page": per_page,
        "has_more": (page * per_page) < total,
    }


@router.post("/messages/{other_user_id}")
def send_dm(
    other_user_id: int,
    body: MessageCreate,
    db:  Session = Depends(get_db),
    me:  User    = Depends(get_current_user),
):
    """REST fallback for sending DM (Socket.IO is preferred)."""
    receiver = db.query(User).filter(User.user_id == other_user_id).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="User not found")

    msg = Message(
        sender_id   = me.user_id,
        receiver_id = other_user_id,
        content     = body.content,
        msg_type    = body.msg_type,
        file_url    = body.file_url,
        reply_to_id = body.reply_to_id,
    )
    db.add(msg)

    notif = Notification(
        user_id      = other_user_id,
        type         = "new_message",
        title        = f"New message from {me.username}",
        body         = (body.content or "Sent a file")[:100],
        icon         = "💬",
        reference_id = 0,
    )
    db.add(notif)
    db.commit()
    db.refresh(msg)

    return msg_out(msg)


@router.delete("/messages/{msg_id}")
def delete_message(
    msg_id: int,
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    msg = db.query(Message).filter(Message.msg_id == msg_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    if msg.sender_id != me.user_id:
        raise HTTPException(status_code=403, detail="Cannot delete others' messages")

    msg.is_deleted = True
    msg.content    = None
    db.commit()
    return {"deleted": True, "msg_id": msg_id}


@router.patch("/messages/{msg_id}")
def edit_message(
    msg_id: int,
    body: MessageUpdate,
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    msg = db.query(Message).filter(Message.msg_id == msg_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    if msg.sender_id != me.user_id:
        raise HTTPException(status_code=403, detail="Cannot edit others' messages")

    msg.content   = body.content
    msg.is_edited = True
    db.commit()
    db.refresh(msg)
    return msg_out(msg)


@router.post("/messages/{msg_id}/react")
def react_to_message(
    msg_id: int,
    body: ReactionCreate,
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    existing = db.query(Reaction).filter(
        Reaction.message_id == msg_id,
        Reaction.user_id    == me.user_id,
        Reaction.emoji      == body.emoji,
    ).first()

    if existing:
        db.delete(existing)
        db.commit()
        return {"action": "removed", "emoji": body.emoji}

    reaction = Reaction(message_id=msg_id, user_id=me.user_id, emoji=body.emoji)
    db.add(reaction)
    db.commit()
    return {"action": "added", "emoji": body.emoji}


# ══════════════════════════════════════════════════════════
#  GROUPS
# ══════════════════════════════════════════════════════════

@router.get("/groups")
def list_my_groups(
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    memberships = db.query(GroupMember).filter(
        GroupMember.user_id == me.user_id).all()

    result = []
    for gm in memberships:
        g = gm.group
        if not g:
            continue

        # Last message
        last_msg = db.query(Message).filter(
            Message.group_id == g.group_id,
            Message.is_deleted == False,
        ).order_by(Message.timestamp.desc()).first()

        # Unread count
        unread = db.query(Message).filter(
            Message.group_id  == g.group_id,
            Message.sender_id != me.user_id,
            Message.is_read   == False,
        ).count()

        result.append({
            "group_id":            g.group_id,
            "group_name":          g.group_name,
            "group_description":   g.group_description,
            "group_icon":          g.group_icon,
            "is_announcement_only":g.is_announcement_only,
            "invite_link":         g.invite_link,
            "member_count":        len(g.members),
            "unread_count":        unread,
            "last_message":        msg_out(last_msg) if last_msg else None,
            "my_role":             gm.role,
        })

    return result


@router.post("/groups")
def create_group(
    body: dict,
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    import secrets as _secrets
    group = Group(
        group_name        = body.get("group_name", "New Group"),
        group_description = body.get("group_description"),
        created_by        = me.user_id,
        invite_link       = _secrets.token_urlsafe(12),
    )
    db.add(group)
    db.flush()

    # Add creator as admin
    creator_member = GroupMember(
        group_id = group.group_id,
        user_id  = me.user_id,
        role     = "admin",
    )
    db.add(creator_member)

    # Add initial members
    for uid in body.get("member_ids", []):
        if uid != me.user_id:
            member = GroupMember(group_id=group.group_id, user_id=uid)
            db.add(member)

    db.commit()
    db.refresh(group)

    return {
        "group_id":  group.group_id,
        "group_name":group.group_name,
        "invite_link":group.invite_link,
        "member_count": len(group.members),
    }


@router.post("/groups/{group_id}/join")
def join_group(
    group_id: int,
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    group = db.query(Group).filter(Group.group_id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    exists = db.query(GroupMember).filter(
        GroupMember.group_id == group_id,
        GroupMember.user_id  == me.user_id,
    ).first()

    if not exists:
        member = GroupMember(group_id=group_id, user_id=me.user_id)
        db.add(member)
        db.commit()

    return {"joined": True, "group_id": group_id}


@router.get("/groups/{group_id}/messages")
def get_group_messages(
    group_id: int,
    page:     int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    # Verify membership
    membership = db.query(GroupMember).filter(
        GroupMember.group_id == group_id,
        GroupMember.user_id  == me.user_id,
    ).first()
    if not membership:
        raise HTTPException(status_code=403, detail="Not a member of this group")

    query = db.query(Message).filter(
        Message.group_id == group_id,
        ~Message.deleted_for.any(me.user_id),
    ).order_by(Message.timestamp.desc())

    total = query.count()
    msgs  = query.offset((page-1)*per_page).limit(per_page).all()
    msgs  = list(reversed(msgs))

    return {
        "messages": [msg_out(m) for m in msgs],
        "total":    total,
        "page":     page,
        "per_page": per_page,
        "has_more": (page * per_page) < total,
    }


@router.post("/groups/{group_id}/messages")
def send_group_message(
    group_id: int,
    body: MessageCreate,
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    membership = db.query(GroupMember).filter(
        GroupMember.group_id == group_id,
        GroupMember.user_id  == me.user_id,
    ).first()
    if not membership:
        raise HTTPException(status_code=403, detail="Not a member")

    msg = Message(
        sender_id   = me.user_id,
        group_id    = group_id,
        content     = body.content,
        msg_type    = body.msg_type,
        file_url    = body.file_url,
        reply_to_id = body.reply_to_id,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg_out(msg)

@router.delete("/messages/{msg_id}/me")
def delete_message_for_me(
    msg_id: int,
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    msg = db.query(Message).filter(Message.msg_id == msg_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")

    deleted_for = msg.deleted_for or []
    if me.user_id not in deleted_for:
        deleted_for = deleted_for + [me.user_id]
    msg.deleted_for = deleted_for
    db.commit()
    return {"deleted_for_me": True, "msg_id": msg_id}

@router.get("/messages/{other_user_id}/media")
def get_dm_media(
    other_user_id: int,
    db: Session = Depends(get_db),
    me: User = Depends(get_current_user),
):
    msgs = db.query(Message).filter(
        or_(
            and_(Message.sender_id == me.user_id,   Message.receiver_id == other_user_id),
            and_(Message.sender_id == other_user_id, Message.receiver_id == me.user_id),
        ),
        Message.group_id == None,
        Message.is_deleted == False,
        Message.msg_type.in_(["image", "audio", "file"]),
        Message.file_url.isnot(None),
    ).order_by(Message.timestamp.desc()).limit(30).all()

    return [
        {"url": m.file_url, "type": m.msg_type, "name": m.content, "msg_id": m.msg_id}
        for m in msgs
    ]


@router.get("/groups/{group_id}/media")
def get_group_media(
    group_id: int,
    db: Session = Depends(get_db),
    me: User = Depends(get_current_user),
):
    membership = db.query(GroupMember).filter(
        GroupMember.group_id == group_id,
        GroupMember.user_id  == me.user_id,
    ).first()
    if not membership:
        raise HTTPException(status_code=403, detail="Not a member")

    msgs = db.query(Message).filter(
        Message.group_id == group_id,
        Message.is_deleted == False,
        Message.msg_type.in_(["image", "audio", "file"]),
        Message.file_url.isnot(None),
    ).order_by(Message.timestamp.desc()).limit(30).all()

    return [
        {"url": m.file_url, "type": m.msg_type, "name": m.content, "msg_id": m.msg_id}
        for m in msgs
    ]