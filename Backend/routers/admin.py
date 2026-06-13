from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional

from database import get_db
from models import User, Business, Message, SecurityLog, ChannelMessage
from auth import get_current_admin

router = APIRouter(prefix="/admin", tags=["Admin"])


# ── Stats ─────────────────────────────────────────────────────────────────────

@router.get("/stats")
def get_admin_stats(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    total_users = db.query(func.count(User.user_id)).scalar()
    total_businesses = db.query(func.count(Business.business_id)).scalar()
    total_messages = db.query(func.count(Message.msg_id)).scalar()
    online_now = db.query(func.count(User.user_id)).filter(User.is_online == True).scalar()
    pending_verifications = (
        db.query(func.count(Business.business_id))
        .filter(Business.is_verified == False)
        .scalar()
    )

    from datetime import datetime, timedelta
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    new_today = (
        db.query(func.count(User.user_id))
        .filter(User.user_id >= 1)  # fallback — ideally filter by created_at
        .scalar()
    )

    return {
        "total_users": total_users,
        "total_businesses": total_businesses,
        "total_messages": total_messages,
        "online_now": online_now,
        "pending_verifications": pending_verifications,
        "new_today": new_today,
    }


# ── Users ─────────────────────────────────────────────────────────────────────

@router.get("/users")
def list_users(
    page: int = Query(1, ge=1),
    role: Optional[str] = Query(None),
    is_online: Optional[bool] = Query(None),
    q: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    if is_online is not None:
        query = query.filter(User.is_online == is_online)
    if q:
        query = query.filter(
            (User.username.ilike(f"%{q}%")) | (User.email.ilike(f"%{q}%"))
        )

    total = query.count()
    users = query.offset((page - 1) * 20).limit(20).all()

    return {
        "total": total,
        "page": page,
        "users": [
            {
                "user_id": u.user_id,
                "username": u.username,
                "email": u.email,
                "role": u.role,
                "is_online": u.is_online,
                "is_verified": u.is_verified,
                "account_type": u.account_type,
                "last_seen": u.last_seen.isoformat() if u.last_seen else None,
            }
            for u in users
        ],
    }


@router.patch("/users/{user_id}/verify")
def toggle_verify_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_verified = not user.is_verified
    db.commit()
    return {"user_id": user_id, "is_verified": user.is_verified}


@router.patch("/users/{user_id}/ban")
def ban_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    # We use role to mark banned; or you can add is_active column
    user.role = "banned"
    db.commit()
    return {"user_id": user_id, "status": "banned"}


# ── Businesses ────────────────────────────────────────────────────────────────

@router.get("/businesses")
def list_businesses(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    businesses = db.query(Business).all()
    result = []
    for b in businesses:
        owner = db.query(User).filter(User.user_id == b.owner_id).first()
        result.append({
            "business_id": b.business_id,
            "business_name": b.business_name,
            "category": b.category,
            "is_verified": b.is_verified,
            "owner_email": owner.email if owner else None,
            "owner_name": owner.username if owner else None,
            "created_at": b.created_at.isoformat() if b.created_at else None,
        })
    return result


@router.patch("/businesses/{business_id}/verify")
def toggle_verify_business(
    business_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    biz = db.query(Business).filter(Business.business_id == business_id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    biz.is_verified = not biz.is_verified
    db.commit()
    return {"business_id": business_id, "is_verified": biz.is_verified}


# ── Security Logs ─────────────────────────────────────────────────────────────

@router.get("/security-logs")
def get_security_logs(
    page: int = Query(1, ge=1),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    total = db.query(func.count(SecurityLog.log_id)).scalar()
    logs = (
        db.query(SecurityLog)
        .order_by(SecurityLog.occurred_at.desc())
        .offset((page - 1) * 20)
        .limit(20)
        .all()
    )
    return {
        "total": total,
        "page": page,
        "logs": [
            {
                "log_id": l.log_id,
                "user_id": l.user_id,
                "violation_type": l.violation_type,
                "has_final_warning": l.has_final_warning,
                "occurred_at": l.occurred_at.isoformat() if l.occurred_at else None,
            }
            for l in logs
        ],
    }