"""
routers/rooms.py  —  OmniChat
GET    /rooms                    — all conversations for sidebar
GET    /rooms/{room_id}/members  — room member list
POST   /rooms/{room_id}/members  — add member (groups only)
DELETE /rooms/{room_id}/members/{user_id} — remove member
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, func
from datetime import datetime
from typing import Optional

from database import get_db
from models import User, Message, Group, GroupMember
from auth import get_current_user

router = APIRouter(tags=["Rooms"])


def dm_room_id(uid_a: int, uid_b: int) -> str:
    lo, hi = sorted([uid_a, uid_b])
    return f"dm_{lo}_{hi}"


def _last_msg_out(msg: Optional[Message]) -> Optional[dict]:
    if not msg:
        return None
    return {
        "content":   msg.content if not msg.is_deleted else "This message was deleted",
        "timestamp": msg.timestamp.isoformat() if msg.timestamp else None,
        "sender_id": msg.sender_id,
        "msg_type":  msg.msg_type,
    }


@router.get("/rooms")
def get_all_rooms(
    db:           Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    rooms = []

    # ── DM conversations ──────────────────────────────────────────
    sent = (
        db.query(Message.receiver_id)
        .filter(Message.sender_id == current_user.user_id,
                Message.receiver_id.isnot(None),
                Message.group_id.is_(None))
        .distinct().all()
    )
    recv = (
        db.query(Message.sender_id)
        .filter(Message.receiver_id == current_user.user_id,
                Message.sender_id.isnot(None),
                Message.group_id.is_(None))
        .distinct().all()
    )

    partner_ids = set()
    for (pid,) in sent: partner_ids.add(pid)
    for (pid,) in recv: partner_ids.add(pid)

    for pid in partner_ids:
        other = db.query(User).filter(User.user_id == pid).first()
        if not other:
            continue

        last_msg = (
            db.query(Message)
            .filter(
                or_(
                    and_(Message.sender_id   == current_user.user_id, Message.receiver_id == pid),
                    and_(Message.sender_id   == pid, Message.receiver_id == current_user.user_id),
                ),
                Message.group_id.is_(None),
            )
            .order_by(Message.timestamp.desc())
            .first()
        )

        unread = (
            db.query(func.count(Message.msg_id))
            .filter(
                Message.sender_id   == pid,
                Message.receiver_id == current_user.user_id,
                Message.is_read     == False,
                Message.group_id.is_(None),
            )
            .scalar() or 0
        )

        rooms.append({
            "room_id":       dm_room_id(current_user.user_id, pid),
            "type":          "dm",
            "user_id":       other.user_id,
            "other_user_id": other.user_id,
            "name":          other.username,
            "username":      other.username,
            "avatar":        other.avatar or other.profile_pic,
            "profile_pic":   other.profile_pic,
            "is_online":     other.is_online,
            "last_seen":     other.last_seen.isoformat() if other.last_seen else None,
            "unread_count":  unread,
            "last_message":  _last_msg_out(last_msg),
            "last_activity": last_msg.timestamp.isoformat() if last_msg else None,
            # ── FIX: nested other_user object with role + account_type ──
            "other_user": {
                "user_id":      other.user_id,
                "username":     other.username,
                "avatar":       other.avatar or other.profile_pic,
                "profile_pic":  other.profile_pic,
                "is_online":    other.is_online,
                "last_seen":    other.last_seen.isoformat() if other.last_seen else None,
                "role":         other.role,           # "user" | "business" | "admin"
                "account_type": other.account_type,   # "personal" | "business"
            },
        })

    # ── Group conversations ───────────────────────────────────────
    memberships = (
        db.query(GroupMember)
        .filter(GroupMember.user_id == current_user.user_id)
        .all()
    )

    for gm in memberships:
        g = db.query(Group).filter(Group.group_id == gm.group_id).first()
        if not g:
            continue

        last_msg = (
            db.query(Message)
            .filter(Message.group_id == g.group_id)
            .order_by(Message.timestamp.desc())
            .first()
        )

        unread = (
            db.query(func.count(Message.msg_id))
            .filter(
                Message.group_id  == g.group_id,
                Message.sender_id != current_user.user_id,
                Message.is_read   == False,
            )
            .scalar() or 0
        )

        rooms.append({
            "room_id":      f"group_{g.group_id}",
            "type":         "group",
            "group_id":     g.group_id,
            "name":         g.group_name,
            "group_name":   g.group_name,
            "description":  g.group_description,
            "avatar":       g.group_icon,
            "member_count": len(g.members),
            "my_role":      gm.role,
            "unread_count": unread,
            "last_message": _last_msg_out(last_msg),
            "last_activity":last_msg.timestamp.isoformat() if last_msg else None,
        })

    # Sort newest first
    rooms.sort(key=lambda r: r.get("last_activity") or "0000", reverse=True)
    return rooms


@router.get("/rooms/{room_id}/members")
def get_room_members(
    room_id:      str,
    db:           Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    if room_id.startswith("group_"):
        group_id = int(room_id.replace("group_", ""))
        members  = db.query(GroupMember).filter(GroupMember.group_id == group_id).all()
        result   = []
        for m in members:
            u = db.query(User).filter(User.user_id == m.user_id).first()
            if u:
                result.append({
                    "user_id":    u.user_id,
                    "username":   u.username,
                    "avatar":     u.avatar or u.profile_pic,
                    "is_online":  u.is_online,
                    "role":       m.role,
                    "joined_at":  m.joined_at.isoformat() if m.joined_at else None,
                })
        return result

    elif room_id.startswith("dm_"):
        parts = room_id.split("_")
        if len(parts) != 3:
            raise HTTPException(status_code=400, detail="Invalid DM room_id format")
        id_a, id_b = int(parts[1]), int(parts[2])
        other_id   = id_b if id_a == current_user.user_id else id_a
        other      = db.query(User).filter(User.user_id == other_id).first()
        if not other:
            raise HTTPException(status_code=404, detail="User not found")
        return [
            {"user_id": current_user.user_id, "username": current_user.username, "role": "member"},
            {"user_id": other.user_id,         "username": other.username,         "role": "member"},
        ]

    raise HTTPException(status_code=400, detail="Invalid room_id format")


@router.post("/rooms/{room_id}/members")
def add_room_member(
    room_id:      str,
    user_id:      int,
    db:           Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    if not room_id.startswith("group_"):
        raise HTTPException(status_code=400, detail="Can only add members to groups")
    group_id = int(room_id.replace("group_", ""))

    caller = db.query(GroupMember).filter(
        GroupMember.group_id == group_id,
        GroupMember.user_id  == current_user.user_id,
        GroupMember.role     == "admin",
    ).first()
    if not caller:
        raise HTTPException(status_code=403, detail="Only admins can add members")

    if db.query(GroupMember).filter(
        GroupMember.group_id == group_id, GroupMember.user_id == user_id
    ).first():
        return {"message": "Already a member"}

    db.add(GroupMember(group_id=group_id, user_id=user_id,
                       role="member", joined_at=datetime.utcnow()))
    db.commit()
    return {"message": "Member added"}


@router.delete("/rooms/{room_id}/members/{user_id}")
def remove_room_member(
    room_id:      str,
    user_id:      int,
    db:           Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    if not room_id.startswith("group_"):
        raise HTTPException(status_code=400, detail="Can only remove members from groups")
    group_id = int(room_id.replace("group_", ""))

    if user_id != current_user.user_id:
        if not db.query(GroupMember).filter(
            GroupMember.group_id == group_id,
            GroupMember.user_id  == current_user.user_id,
            GroupMember.role     == "admin",
        ).first():
            raise HTTPException(status_code=403, detail="Only admins can remove members")

    membership = db.query(GroupMember).filter(
        GroupMember.group_id == group_id, GroupMember.user_id == user_id
    ).first()
    if not membership:
        raise HTTPException(status_code=404, detail="Member not found")

    db.delete(membership)
    db.commit()
    return {"message": "Member removed"}