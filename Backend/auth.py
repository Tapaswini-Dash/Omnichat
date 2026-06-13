import os
import redis
import uuid
from datetime import datetime, timedelta
from typing import Optional

from fastapi import Depends, HTTPException, Request, Response
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from database import get_db

# ── Config ────────────────────────────────────────────────────────────────────
JWT_SECRET         = os.getenv("JWT_SECRET", "change-this-secret-key-in-production")
JWT_REFRESH_SECRET = os.getenv("JWT_REFRESH_SECRET", "change-this-refresh-secret-key")
ALGORITHM          = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES  = 15
REFRESH_TOKEN_EXPIRE_DAYS    = 7
MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_MINUTES    = 15

# ── Redis ─────────────────────────────────────────────────────────────────────
REDIS_URL    = os.getenv("REDIS_URL", "redis://localhost:6379")
redis_client = redis.from_url(REDIS_URL, decode_responses=True)

# ── Password hashing ──────────────────────────────────────────────────────────
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


# ── Access Token ──────────────────────────────────────────────────────────────
def create_access_token(data: dict) -> str:
    payload = data.copy()
    payload["exp"]  = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload["type"] = "access"
    return jwt.encode(payload, JWT_SECRET, algorithm=ALGORITHM)


def verify_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


# ── Refresh Token ─────────────────────────────────────────────────────────────
def create_refresh_token() -> str:
    return uuid.uuid4().hex + uuid.uuid4().hex


def store_refresh_token(user_id: int, token: str, db: Session):
    from models import RefreshToken
    expires_at = datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    record = RefreshToken(
        user_id=user_id,
        token=token,
        expires_at=expires_at,
        is_revoked=False,
        created_at=datetime.utcnow(),
    )
    db.add(record)
    db.commit()


def verify_refresh_token(token: str, db: Session):
    from models import RefreshToken
    record = db.query(RefreshToken).filter(
        RefreshToken.token == token,
        RefreshToken.is_revoked == False,
    ).first()

    if not record:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    if record.expires_at < datetime.utcnow():
        record.is_revoked = True
        db.commit()
        raise HTTPException(status_code=401, detail="Refresh token expired")

    return record


def revoke_refresh_token(token: str, db: Session):
    from models import RefreshToken
    record = db.query(RefreshToken).filter(RefreshToken.token == token).first()
    if record:
        record.is_revoked = True
        db.commit()


def revoke_all_refresh_tokens(user_id: int, db: Session):
    from models import RefreshToken
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user_id,
        RefreshToken.is_revoked == False,
    ).update({"is_revoked": True})
    db.commit()


# ── Cookie helpers ────────────────────────────────────────────────────────────
def set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    is_prod = os.getenv("ENV", "development") == "production"
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=is_prod,
        samesite="lax",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=is_prod,
        samesite="lax",
        max_age=REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        path="/auth/refresh",
    )


def clear_auth_cookies(response: Response):
    response.delete_cookie("access_token",  path="/")
    response.delete_cookie("refresh_token", path="/auth/refresh")


# ── Rate limiting ─────────────────────────────────────────────────────────────
def get_rate_limit_key(ip: str, email: str) -> str:
    return f"login_attempts:{ip}:{email}"


def check_rate_limit(ip: str, email: str):
    key      = get_rate_limit_key(ip, email)
    attempts = redis_client.get(key)
    if attempts and int(attempts) >= MAX_LOGIN_ATTEMPTS:
        ttl = redis_client.ttl(key)
        raise HTTPException(
            status_code=429,
            detail=f"Too many failed attempts. Try again in {ttl // 60 + 1} minutes.",
        )


def record_failed_attempt(ip: str, email: str):
    key  = get_rate_limit_key(ip, email)
    pipe = redis_client.pipeline()
    pipe.incr(key)
    pipe.expire(key, LOCKOUT_MINUTES * 60)
    pipe.execute()


def clear_rate_limit(ip: str, email: str):
    redis_client.delete(get_rate_limit_key(ip, email))


# ── Get current user from cookie ──────────────────────────────────────────────
def get_current_user(request: Request, db: Session = Depends(get_db)):
    from models import User

    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    payload = verify_token(token)
    user_id = int(payload.get("sub", 0))

    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if user.role == "banned":
        raise HTTPException(status_code=403, detail="Account banned")

    return user


def get_current_business_user(current_user=Depends(get_current_user)):
    if current_user.role != "business":
        raise HTTPException(status_code=403, detail="Business account required")
    return current_user


def get_current_admin(current_user=Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


# ── Standalone token verifier for server.py (no FastAPI dependencies) ─────────
def get_user_from_token(token: str, db: Session):
    """Used by server.py socket auth — no Request/Depends needed."""
    from models import User
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        if payload.get("type") != "access":
            return None
        user_id = int(payload.get("sub", 0))
        return db.query(User).filter(User.user_id == user_id).first()
    except Exception:
        return None