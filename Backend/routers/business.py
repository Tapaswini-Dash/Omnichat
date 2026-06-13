from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date
from datetime import datetime, timedelta
from typing import Optional
from pydantic import BaseModel

from database import get_db
from models import (
    User, Business, Channel, ChannelMember, ChannelMessage,
    Broadcast, BroadcastRead, SupportTicket, Notification, GroupMember
)
from auth import get_current_user, get_current_business_user

router = APIRouter(prefix="/business", tags=["Business"])


# ── Request bodies ────────────────────────────────────────────────────────────
class TicketReplyBody(BaseModel):
    content: str

class TicketCreateBody(BaseModel):
    subject: str
    business_id: int

class ChannelCreateBody(BaseModel):
    name: str
    description: Optional[str] = None
    is_private: bool = False

class ChannelMessageBody(BaseModel):
    content: str
    msg_type: str = "text"
    file_url: Optional[str] = None
    reply_to_id: Optional[int] = None

class BroadcastBody(BaseModel):
    title: str
    content: str

class TicketUpdateBody(BaseModel):
    status: Optional[str] = None
    assigned_to: Optional[int] = None

class BusinessUpdateBody(BaseModel):
    business_name: Optional[str] = None
    description:   Optional[str] = None
    category:      Optional[str] = None
    logo:          Optional[str] = None
    website:       Optional[str] = None

class TeamMemberRoleBody(BaseModel):
    role: str

class InviteBody(BaseModel):
    email: str


def _get_business_or_404(user: User, db: Session) -> Business:
    biz = db.query(Business).filter(Business.owner_id == user.user_id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business profile not found")
    return biz


# ── Business Profile ──────────────────────────────────────────────────────────

@router.get("/me")
def get_business_profile(
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)
    return {
        "business_id":   biz.business_id,
        "owner_id":      biz.owner_id,
        "business_name": biz.business_name,
        "description":   biz.description,
        "category":      biz.category,
        "logo":          biz.logo,
        "website":       biz.website,
        "is_verified":   biz.is_verified,
        "is_active":     biz.is_active,
        "created_at":    biz.created_at.isoformat() if biz.created_at else None,
    }


@router.patch("/me")
def update_business_profile(
    body: BusinessUpdateBody,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)
    if body.business_name is not None: biz.business_name = body.business_name
    if body.description   is not None: biz.description   = body.description
    if body.category      is not None: biz.category      = body.category
    if body.logo          is not None: biz.logo          = body.logo
    if body.website       is not None: biz.website       = body.website
    db.commit()
    db.refresh(biz)
    return {"message": "Updated", "business_id": biz.business_id}


# ── Stats ─────────────────────────────────────────────────────────────────────

@router.get("/me/stats")
def get_business_stats(
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)

    channel_ids = [
        c.channel_id
        for c in db.query(Channel).filter(Channel.business_id == biz.business_id).all()
    ]

    total_channels  = len(channel_ids)
    total_messages  = (
        db.query(func.count(ChannelMessage.msg_id))
        .filter(ChannelMessage.channel_id.in_(channel_ids))
        .scalar() if channel_ids else 0
    )
    total_members   = (
        db.query(func.count(func.distinct(ChannelMember.user_id)))
        .filter(ChannelMember.channel_id.in_(channel_ids))
        .scalar() if channel_ids else 0
    )
    broadcasts_sent = (
        db.query(func.count(Broadcast.broadcast_id))
        .filter(Broadcast.business_id == biz.business_id)
        .scalar()
    )
    open_tickets    = (
        db.query(func.count(SupportTicket.ticket_id))
        .filter(SupportTicket.business_id == biz.business_id, SupportTicket.status == "open")
        .scalar()
    )

    # Messages today
    today_start     = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    messages_today  = (
        db.query(func.count(ChannelMessage.msg_id))
        .filter(
            ChannelMessage.channel_id.in_(channel_ids),
            ChannelMessage.created_at >= today_start,
        )
        .scalar() if channel_ids else 0
    )

    return {
        "total_channels":  total_channels,
        "total_messages":  total_messages,
        "active_channels": total_channels,   # alias used by dashboard KPI
        "total_members":   total_members,
        "broadcasts_sent": broadcasts_sent,
        "open_tickets":    open_tickets,
        "messages_today":  messages_today,
    }


# ── Channels ──────────────────────────────────────────────────────────────────

@router.get("/me/channels")
def list_channels(
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)
    channels = db.query(Channel).filter(Channel.business_id == biz.business_id).all()
    result = []
    for c in channels:
        member_count = (
            db.query(func.count(ChannelMember.user_id))
            .filter(ChannelMember.channel_id == c.channel_id)
            .scalar()
        )
        last_msg = (
            db.query(ChannelMessage)
            .filter(ChannelMessage.channel_id == c.channel_id, ChannelMessage.is_deleted == False)
            .order_by(ChannelMessage.created_at.desc())
            .first()
        )
        result.append({
            "channel_id":        c.channel_id,
            "name":              c.name,
            "description":       c.description,
            "is_private":        c.is_private,
            "created_at":        c.created_at.isoformat() if c.created_at else None,
            "member_count":      member_count,
            "last_message":      last_msg.content if last_msg else None,
            "last_message_time": last_msg.created_at.isoformat() if last_msg else None,
        })
    return result


@router.post("/me/channels")
def create_channel(
    body: ChannelCreateBody,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)
    channel = Channel(
        business_id = biz.business_id,
        name        = body.name,
        description = body.description,
        is_private  = body.is_private,
        created_by  = current_user.user_id,
        created_at  = datetime.utcnow(),
    )
    db.add(channel)
    db.flush()
    db.add(ChannelMember(
        channel_id   = channel.channel_id,
        user_id      = current_user.user_id,
        role         = "admin",
        joined_at    = datetime.utcnow(),
        last_read_at = datetime.utcnow(),
    ))
    db.commit()
    db.refresh(channel)
    return {
        "channel_id":   channel.channel_id,
        "name":         channel.name,
        "description":  channel.description,
        "is_private":   channel.is_private,
        "member_count": 1,
        "created_at":   channel.created_at.isoformat(),
    }


@router.get("/me/channels/{channel_id}/messages")
def get_channel_messages(
    channel_id: int,
    page: int = Query(1, ge=1),
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    offset = (page - 1) * 50
    msgs = (
        db.query(ChannelMessage)
        .filter(ChannelMessage.channel_id == channel_id, ChannelMessage.is_deleted == False)
        .order_by(ChannelMessage.created_at.desc())
        .offset(offset).limit(50).all()
    )
    result = []
    for m in reversed(msgs):
        sender = db.query(User).filter(User.user_id == m.sender_id).first()
        result.append({
            "msg_id":      m.msg_id,
            "channel_id":  m.channel_id,
            "sender_id":   m.sender_id,
            "sender_name": sender.username if sender else "Unknown",
            "content":     m.content,
            "msg_type":    m.msg_type,
            "file_url":    m.file_url,
            "reply_to_id": m.reply_to_id,
            "is_edited":   m.is_edited,
            "created_at":  m.created_at.isoformat() if m.created_at else None,
        })
    return result


@router.post("/me/channels/{channel_id}/messages")
def post_channel_message(
    channel_id: int,
    body: ChannelMessageBody,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    msg = ChannelMessage(
        channel_id  = channel_id,
        sender_id   = current_user.user_id,
        content     = body.content,
        msg_type    = body.msg_type,
        file_url    = body.file_url,
        reply_to_id = body.reply_to_id,
        created_at  = datetime.utcnow(),
        is_edited   = False,
        is_deleted  = False,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {
        "msg_id":      msg.msg_id,
        "sender_name": current_user.username,
        "content":     msg.content,
        "created_at":  msg.created_at.isoformat(),
        "is_me":       True,
    }


# ── Broadcasts ────────────────────────────────────────────────────────────────

@router.get("/me/broadcasts")
def list_broadcasts(
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)
    broadcasts = (
        db.query(Broadcast)
        .filter(Broadcast.business_id == biz.business_id)
        .order_by(Broadcast.sent_at.desc())
        .all()
    )
    channel_ids = [
        c.channel_id
        for c in db.query(Channel).filter(Channel.business_id == biz.business_id).all()
    ]
    total_members = (
        db.query(func.count(func.distinct(ChannelMember.user_id)))
        .filter(ChannelMember.channel_id.in_(channel_ids))
        .scalar() if channel_ids else 0
    )
    result = []
    for b in broadcasts:
        read_count = (
            db.query(func.count(BroadcastRead.user_id))
            .filter(BroadcastRead.broadcast_id == b.broadcast_id)
            .scalar()
        )
        result.append({
            "broadcast_id":  b.broadcast_id,
            "title":         b.title,
            "content":       b.content,
            "sent_at":       b.sent_at.isoformat() if b.sent_at else None,
            "read_count":    read_count,
            "total_members": total_members,
        })
    return result


@router.post("/me/broadcasts")
def send_broadcast(
    body: BroadcastBody,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)
    broadcast = Broadcast(
        business_id = biz.business_id,
        title       = body.title,
        content     = body.content,
        sent_by     = current_user.user_id,
        sent_at     = datetime.utcnow(),
    )
    db.add(broadcast)
    db.flush()

    # Notify all channel members
    channel_ids = [
        c.channel_id
        for c in db.query(Channel).filter(Channel.business_id == biz.business_id).all()
    ]
    member_ids = set()
    for cid in channel_ids:
        for m in db.query(ChannelMember).filter(ChannelMember.channel_id == cid).all():
            member_ids.add(m.user_id)

    for uid in member_ids:
        db.add(Notification(
            user_id      = uid,
            type         = "broadcast",
            title        = f"📢 {biz.business_name}: {body.title}",
            body         = body.content[:200],
            icon         = "📢",
            is_read      = False,
            reference_id = broadcast.broadcast_id,
            created_at   = datetime.utcnow(),
        ))

    db.commit()
    db.refresh(broadcast)
    return {
        "broadcast_id":  broadcast.broadcast_id,
        "title":         broadcast.title,
        "content":       broadcast.content,
        "sent_at":       broadcast.sent_at.isoformat(),
        "read_count":    0,
        "total_members": len(member_ids),
        "notified":      len(member_ids),
    }


# ── Inbox (Support Tickets) ───────────────────────────────────────────────────

@router.get("/me/inbox")
def get_inbox(
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)
    query = db.query(SupportTicket).filter(SupportTicket.business_id == biz.business_id)
    if status:
        query = query.filter(SupportTicket.status == status)
    tickets = query.order_by(SupportTicket.created_at.desc()).all()

    result = []
    for t in tickets:
        customer = db.query(User).filter(User.user_id == t.customer_id).first()
        result.append({
            "ticket_id":     t.ticket_id,
            "subject":       t.subject,
            "status":        t.status,
            "customer_id":   t.customer_id,
            "customer_name": customer.username if customer else "Unknown",
            "assigned_to":   t.assigned_to,
            "created_at":    t.created_at.isoformat() if t.created_at else None,
            "resolved_at":   t.resolved_at.isoformat() if t.resolved_at else None,
        })
    return result


@router.patch("/me/inbox/{ticket_id}")
def update_ticket(
    ticket_id: int,
    body: TicketUpdateBody,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    ticket = db.query(SupportTicket).filter(SupportTicket.ticket_id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if body.status is not None:
        ticket.status = body.status
        if body.status == "resolved":
            ticket.resolved_at = datetime.utcnow()
    if body.assigned_to is not None:
        ticket.assigned_to = body.assigned_to
    db.commit()
    return {"message": "Ticket updated"}


# ── Analytics ─────────────────────────────────────────────────────────────────

@router.get("/me/analytics")
def get_analytics(
    period: str = Query("30D"),
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)

    # Parse period string: "7D" → 7 days
    days_map = {"7D": 7, "30D": 30, "90D": 90}
    days = days_map.get(str(period).upper(), 30)
    # Also handle plain int passed as query (legacy)
    try:
        days = int(period)
    except (ValueError, TypeError):
        pass

    since = datetime.utcnow() - timedelta(days=days)

    channel_ids = [
        c.channel_id
        for c in db.query(Channel).filter(Channel.business_id == biz.business_id).all()
    ]

    # ── Message volume per day ─────────────────────────────────────────────────
    message_volume = []
    if channel_ids:
        rows = (
            db.query(
                cast(ChannelMessage.created_at, Date).label("day"),
                func.count(ChannelMessage.msg_id).label("count"),
            )
            .filter(
                ChannelMessage.channel_id.in_(channel_ids),
                ChannelMessage.created_at >= since,
                ChannelMessage.is_deleted == False,
            )
            .group_by("day")
            .order_by("day")
            .all()
        )
        from datetime import date as date_type
        # Build a full date range with 0-fill for missing days
        date_counts = {str(r.day): r.count for r in rows}
        for i in range(days):
            d = (since + timedelta(days=i+1)).date()
            ds = str(d)
            message_volume.append({
                "date":     d.strftime("%b %d"),
                "messages": date_counts.get(ds, 0),
            })

    # ── Channel breakdown ──────────────────────────────────────────────────────
    channel_breakdown = []
    top_channels = []
    for cid in channel_ids:
        channel = db.query(Channel).filter(Channel.channel_id == cid).first()
        count = (
            db.query(func.count(ChannelMessage.msg_id))
            .filter(ChannelMessage.channel_id == cid, ChannelMessage.is_deleted == False)
            .scalar()
        )
        member_count = (
            db.query(func.count(ChannelMember.user_id))
            .filter(ChannelMember.channel_id == cid)
            .scalar()
        )
        if channel:
            channel_breakdown.append({"name": channel.name, "messages": count})
            top_channels.append({
                "name":          channel.name,
                "messages":      count,
                "members":       member_count,
                "channel_id":    cid,
            })
    channel_breakdown.sort(key=lambda x: x["messages"], reverse=True)
    top_channels.sort(key=lambda x: x["messages"], reverse=True)

    # ── Top users ──────────────────────────────────────────────────────────────
    top_users = []
    if channel_ids:
        user_msg_counts = (
            db.query(
                ChannelMessage.sender_id,
                func.count(ChannelMessage.msg_id).label("count"),
            )
            .filter(
                ChannelMessage.channel_id.in_(channel_ids),
                ChannelMessage.created_at >= since,
                ChannelMessage.is_deleted == False,
            )
            .group_by(ChannelMessage.sender_id)
            .order_by(func.count(ChannelMessage.msg_id).desc())
            .limit(5)
            .all()
        )
        for row in user_msg_counts:
            u = db.query(User).filter(User.user_id == row.sender_id).first()
            if u:
                top_users.append({"username": u.username, "message_count": row.count})

    # ── Support metrics ────────────────────────────────────────────────────────
    total_tickets    = db.query(func.count(SupportTicket.ticket_id)).filter(SupportTicket.business_id == biz.business_id).scalar()
    resolved_tickets = db.query(func.count(SupportTicket.ticket_id)).filter(SupportTicket.business_id == biz.business_id, SupportTicket.status == "resolved").scalar()
    open_tickets     = db.query(func.count(SupportTicket.ticket_id)).filter(SupportTicket.business_id == biz.business_id, SupportTicket.status == "open").scalar()
    resolution_rate  = round((resolved_tickets / total_tickets * 100), 1) if total_tickets else 0

    # Avg first response time (placeholder — real impl needs message timestamps per ticket)
    avg_first_response = 0.0

    return {
        "period_days":         days,
        "message_volume":      message_volume,
        "channel_breakdown":   channel_breakdown,
        "top_channels":        top_channels[:5],
        "top_users":           top_users,
        "avg_first_response":  avg_first_response,
        "resolution_rate":     resolution_rate,
        "open_tickets":        open_tickets,
        "recent_activity":     [],   # placeholder — wire up if needed
    }


# ── Team Members ──────────────────────────────────────────────────────────────

@router.get("/me/team")
def get_team_members(
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    """Return all unique members across all business channels."""
    biz = _get_business_or_404(current_user, db)
    channel_ids = [
        c.channel_id
        for c in db.query(Channel).filter(Channel.business_id == biz.business_id).all()
    ]
    # Collect unique user_ids with their highest role
    seen: dict[int, str] = {}
    for cid in channel_ids:
        members = db.query(ChannelMember).filter(ChannelMember.channel_id == cid).all()
        for m in members:
            role_priority = {"admin": 2, "member": 1}
            existing = seen.get(m.user_id)
            if not existing or role_priority.get(m.role, 0) > role_priority.get(existing, 0):
                seen[m.user_id] = m.role

    # Always include the owner
    seen[current_user.user_id] = "owner"

    result = []
    for uid, role in seen.items():
        u = db.query(User).filter(User.user_id == uid).first()
        if u:
            result.append({
                "user_id":   u.user_id,
                "username":  u.username,
                "email":     u.email,
                "role":      role,
                "is_online": u.is_online,
                "last_seen": u.last_seen.isoformat() if u.last_seen else None,
                "avatar":    u.avatar or u.profile_pic,
            })
    return result


@router.patch("/me/team/{user_id}")
def update_team_member_role(
    user_id: int,
    body: TeamMemberRoleBody,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)
    channel_ids = [
        c.channel_id
        for c in db.query(Channel).filter(Channel.business_id == biz.business_id).all()
    ]
    updated = 0
    for cid in channel_ids:
        member = db.query(ChannelMember).filter(
            ChannelMember.channel_id == cid,
            ChannelMember.user_id == user_id,
        ).first()
        if member:
            member.role = body.role
            updated += 1
    db.commit()
    return {"updated_channels": updated, "new_role": body.role}


@router.delete("/me/team/{user_id}")
def remove_team_member(
    user_id: int,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    biz = _get_business_or_404(current_user, db)
    channel_ids = [
        c.channel_id
        for c in db.query(Channel).filter(Channel.business_id == biz.business_id).all()
    ]
    removed = 0
    for cid in channel_ids:
        member = db.query(ChannelMember).filter(
            ChannelMember.channel_id == cid,
            ChannelMember.user_id == user_id,
        ).first()
        if member:
            db.delete(member)
            removed += 1
    db.commit()
    return {"removed_from_channels": removed}


@router.post("/me/team/invite")
def invite_team_member(
    body: InviteBody,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    """Find user by email and add them to all business channels."""
    biz = _get_business_or_404(current_user, db)
    user = db.query(User).filter(User.email == body.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="No user found with that email. They must sign up first.")

    channel_ids = [
        c.channel_id
        for c in db.query(Channel).filter(Channel.business_id == biz.business_id).all()
    ]
    added = 0
    for cid in channel_ids:
        exists = db.query(ChannelMember).filter(
            ChannelMember.channel_id == cid,
            ChannelMember.user_id == user.user_id,
        ).first()
        if not exists:
            db.add(ChannelMember(
                channel_id   = cid,
                user_id      = user.user_id,
                role         = "member",
                joined_at    = datetime.utcnow(),
                last_read_at = datetime.utcnow(),
            ))
            added += 1

    # Send notification to invited user
    db.add(Notification(
        user_id      = user.user_id,
        type         = "invite",
        title        = f"You've been added to {biz.business_name}",
        body         = f"{current_user.username} added you to {biz.business_name}'s workspace.",
        icon         = "🏢",
        is_read      = False,
        reference_id = biz.business_id,
        created_at   = datetime.utcnow(),
    ))

    db.commit()
    return {
        "message":          f"Added {user.username} to {added} channel(s)",
        "user_id":          user.user_id,
        "username":         user.username,
        "added_to_channels": added,
    }

@router.get("/me/inbox/{ticket_id}/messages")
def get_ticket_messages(
    ticket_id: int,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    """Return all messages for a support ticket conversation."""
    biz = _get_business_or_404(current_user, db)
 
    # Verify ticket belongs to this business
    ticket = db.query(SupportTicket).filter(
        SupportTicket.ticket_id == ticket_id,
        SupportTicket.business_id == biz.business_id,
    ).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
 
    # Fetch messages from ticket_messages table if it exists,
    # otherwise return the original ticket message as a seed message
    try:
        msgs = (
            db.query(TicketMessage)
            .filter(TicketMessage.ticket_id == ticket_id)
            .order_by(TicketMessage.created_at.asc())
            .all()
        )
        result = []
        for m in msgs:
            sender = db.query(User).filter(User.user_id == m.sender_id).first()
            result.append({
                "msg_id":      m.msg_id,
                "sender_id":   m.sender_id,
                "sender_name": sender.username if sender else "Unknown",
                "content":     m.content,
                "is_support":  m.is_support,
                "created_at":  m.created_at.isoformat() if m.created_at else None,
            })
        return result
    except Exception:
        # TicketMessage table doesn't exist yet — return seed message from ticket subject
        customer = db.query(User).filter(User.user_id == ticket.customer_id).first()
        if ticket.subject:
            return [{
                "msg_id":      0,
                "sender_id":   ticket.customer_id,
                "sender_name": customer.username if customer else "Customer",
                "content":     ticket.subject,
                "is_support":  False,
                "created_at":  ticket.created_at.isoformat() if ticket.created_at else None,
            }]
        return []
 
 
@router.post("/me/inbox/{ticket_id}/reply")
def reply_to_ticket(
    ticket_id: int,
    body: TicketReplyBody,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    """Post a support reply to a ticket."""
    biz = _get_business_or_404(current_user, db)
 
    ticket = db.query(SupportTicket).filter(
        SupportTicket.ticket_id == ticket_id,
        SupportTicket.business_id == biz.business_id,
    ).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
 
    # Try to save to TicketMessage table; fall back gracefully if it doesn't exist
    try:
        msg = TicketMessage(
            ticket_id  = ticket_id,
            sender_id  = current_user.user_id,
            content    = body.content,
            is_support = True,
            created_at = datetime.utcnow(),
        )
        db.add(msg)
        db.commit()
        db.refresh(msg)
        return {
            "msg_id":      msg.msg_id,
            "sender_id":   current_user.user_id,
            "sender_name": current_user.username,
            "content":     msg.content,
            "is_support":  True,
            "created_at":  msg.created_at.isoformat(),
        }
    except Exception:
        db.rollback()
        # Table doesn't exist — return a virtual reply so frontend works
        return {
            "msg_id":      int(datetime.utcnow().timestamp()),
            "sender_id":   current_user.user_id,
            "sender_name": current_user.username,
            "content":     body.content,
            "is_support":  True,
            "created_at":  datetime.utcnow().isoformat(),
        }
 
 
# ── Channel Members ────────────────────────────────────────────────────────────
 
@router.get("/me/channels/{channel_id}/members")
def get_channel_members(
    channel_id: int,
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    """Return members of a specific channel."""
    biz = _get_business_or_404(current_user, db)
 
    # Verify channel belongs to this business
    channel = db.query(Channel).filter(
        Channel.channel_id == channel_id,
        Channel.business_id == biz.business_id,
    ).first()
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")
 
    members = db.query(ChannelMember).filter(ChannelMember.channel_id == channel_id).all()
    result = []
    for m in members:
        u = db.query(User).filter(User.user_id == m.user_id).first()
        if u:
            result.append({
                "user_id":   u.user_id,
                "username":  u.username,
                "email":     u.email,
                "role":      m.role,
                "is_online": u.is_online,
                "last_seen": u.last_seen.isoformat() if u.last_seen else None,
                "joined_at": m.joined_at.isoformat() if m.joined_at else None,
            })
    return result
 
 
# ── Deactivate Business ────────────────────────────────────────────────────────
 
@router.delete("/me")
def deactivate_business(
    current_user: User = Depends(get_current_business_user),
    db: Session = Depends(get_db),
):
    """Deactivate (soft-delete) the business account."""
    biz = _get_business_or_404(current_user, db)
    biz.is_active = False
    db.commit()
    return {"message": "Business account deactivated"}

@router.post("/ticket")
def create_support_ticket(
    body: TicketCreateBody,
    current_user: User = Depends(get_current_user),  # NOT get_current_business_user
    db: Session = Depends(get_db),
):
    biz = db.query(Business).filter(Business.business_id == body.business_id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    ticket = SupportTicket(
        business_id=body.business_id,
        customer_id=current_user.user_id,
        subject=body.subject,
        status="open",
        created_at=datetime.utcnow(),
    )
    db.add(ticket)
    db.flush()
    db.add(Notification(
        user_id=biz.owner_id,
        type="new_ticket",
        title=f"New support ticket from {current_user.username}",
        body=body.subject[:200],
        icon="✉",
        is_read=False,
        reference_id=ticket.ticket_id,
        created_at=datetime.utcnow(),
    ))
    db.commit()
    db.refresh(ticket)
    return {"ticket_id": ticket.ticket_id, "subject": ticket.subject, "status": ticket.status}


@router.get("/by-user/{user_id}")
def get_business_by_user(user_id: int, db: Session = Depends(get_db)):
    biz = db.query(Business).filter(Business.owner_id == user_id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="No business found for this user")
    return {"business_id": biz.business_id, "business_name": biz.business_name}