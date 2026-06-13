"""
routers/users.py  —  OmniChat
GET    /users                            — search users
GET    /users/{user_id}                  — public profile
PATCH  /users/me                         — update profile + settings
DELETE /users/me/messages                — clear all my DM history (for me only)
GET    /users/me/notifications           — list notifications
PATCH  /users/me/notifications/{id}/read
GET    /users/online                     — all currently online users
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional

from database import get_db
from models import User, Notification, Message
from schemas import UserUpdateRequest
from auth import get_current_user

router = APIRouter(tags=["Users"])


def user_pub(u: User) -> dict:
    return {
        "user_id":        u.user_id,
        "username":       u.username,
        "email":          u.email,
        "role":           u.role,
        "avatar":         u.avatar or u.profile_pic,
        "bio":            u.bio,
        "is_online":      u.is_online,
        "last_seen":      u.last_seen.isoformat() if u.last_seen else None,
        "is_verified":    u.is_verified,
        "created_at":     u.created_at.isoformat() if u.created_at else None,
        # ── Settings ──────────────────────────────────────────────────────────
        "notif_sound":    getattr(u, "notif_sound",    True),
        "notif_previews": getattr(u, "notif_previews", True),
        "read_receipts":  getattr(u, "read_receipts",  True),
    }


# ── GET /users ────────────────────────────────────────────────────

@router.get("/users")
def search_users(
    q:        Optional[str] = Query(None, description="Search by username or email"),
    page:     int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    query = db.query(User).filter(User.user_id != me.user_id)

    if q:
        like = f"%{q}%"
        query = query.filter(
            (User.username.ilike(like)) | (User.email.ilike(like))
        )

    total = query.count()
    users = query.order_by(User.is_online.desc(), User.username) \
                 .offset((page-1)*per_page).limit(per_page).all()

    return {
        "users":    [user_pub(u) for u in users],
        "total":    total,
        "page":     page,
        "per_page": per_page,
    }


# ── GET /users/online ─────────────────────────────────────────────

@router.get("/users/online")
def get_online_users(
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    """Returns all currently online users (excluding self)."""
    users = db.query(User).filter(
        User.is_online  == True,
        User.user_id    != me.user_id,
    ).order_by(User.username).all()
    return [user_pub(u) for u in users]


# ── GET /users/{user_id} ──────────────────────────────────────────

@router.get("/users/{user_id}")
def get_user_profile(
    user_id: int,
    db: Session = Depends(get_db),
    _:  User    = Depends(get_current_user),
):
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="User not found")
    return user_pub(user)


# ── PATCH /users/me ───────────────────────────────────────────────

@router.patch("/users/me")
def update_profile(
    body: UserUpdateRequest,
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    # ── Profile fields ────────────────────────────────────────────
    if body.username is not None:
        exists = db.query(User).filter(
            User.username == body.username,
            User.user_id  != me.user_id,
        ).first()
        if exists:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Username already taken")
        me.username = body.username

    if body.bio    is not None: me.bio    = body.bio
    if body.avatar is not None: me.avatar = body.avatar

    # ── Settings fields ───────────────────────────────────────────
    if body.notif_sound    is not None: me.notif_sound    = body.notif_sound
    if body.notif_previews is not None: me.notif_previews = body.notif_previews
    if body.read_receipts  is not None: me.read_receipts  = body.read_receipts

    db.commit()
    db.refresh(me)
    return user_pub(me)


# ── DELETE /users/me/messages — Clear chat history (for me only) ──

@router.delete("/users/me/messages")
def clear_my_message_history(
    db: Session  = Depends(get_db),
    me: User     = Depends(get_current_user),
):
    """
    Soft-deletes all DM messages where the current user is sender OR receiver.
    Sets is_deleted=True so the other party still has their copy.
    Does NOT touch group messages.
    """
    updated = db.query(Message).filter(
        Message.group_id    == None,    # DMs only, not groups
        Message.is_deleted  == False,
        (
            (Message.sender_id   == me.user_id) |
            (Message.receiver_id == me.user_id)
        ),
    ).update({"is_deleted": True}, synchronize_session=False)

    db.commit()
    return {"cleared": updated, "message": f"Cleared {updated} messages from your history."}


# ── GET /users/me/notifications ───────────────────────────────────

@router.get("/users/me/notifications")
def get_notifications(
    page:     int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    total = db.query(Notification).filter(
        Notification.user_id == me.user_id).count()

    notifs = db.query(Notification).filter(
        Notification.user_id == me.user_id,
    ).order_by(Notification.created_at.desc()) \
     .offset((page-1)*per_page).limit(per_page).all()

    return {
        "notifications": [{
            "notif_id":    n.notif_id,
            "type":        n.type,
            "title":       n.title,
            "body":        n.body,
            "icon":        n.icon,
            "is_read":     n.is_read,
            "reference_id":n.reference_id,
            "created_at":  n.created_at.isoformat(),
        } for n in notifs],
        "total":    total,
        "unread":   sum(1 for n in notifs if not n.is_read),
    }


# ── PATCH /users/me/notifications/{id}/read ──────────────────────

@router.patch("/users/me/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    db: Session = Depends(get_db),
    me: User    = Depends(get_current_user),
):
    notif = db.query(Notification).filter(
        Notification.notif_id == notif_id,
        Notification.user_id  == me.user_id,
    ).first()
    if notif:
        notif.is_read = True
        db.commit()
    return {"read": True}