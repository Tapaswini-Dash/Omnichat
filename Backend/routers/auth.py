"""
routers/auth.py  —  OmniChat
POST /auth/signup
POST /auth/login
POST /auth/google
GET  /auth/me
POST /auth/logout
POST /auth/refresh
GET  /auth/token
"""

import os
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from datetime import datetime

from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

from database import get_db
from models import User, Business
from schemas import (
    SignupRequest, LoginRequest, GoogleAuthRequest,
    TokenResponse, UserOut
)
from auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, create_refresh_token, store_refresh_token,
    verify_refresh_token, set_auth_cookies
)

router = APIRouter(tags=["Auth"])


@router.post("/signup", response_model=TokenResponse)
def signup(body: SignupRequest, response: Response, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(User).filter(User.username == body.name).first():
        raise HTTPException(status_code=400, detail="Username already taken")

    user = User(
        username      = body.name,
        email         = body.email,
        password_hash = hash_password(body.password),
        role          = body.role,
        account_type  = "business" if body.role == "business" else "personal",
        is_online     = True,
        last_seen     = datetime.utcnow(),
    )
    db.add(user)
    db.flush()

    if body.role == "business" and body.business_name:
        db.add(Business(
            owner_id      = user.user_id,
            business_name = body.business_name,
            category      = body.category,
            description   = body.business_description,
        ))

    db.commit()
    db.refresh(user)

    token         = create_access_token({"sub": str(user.user_id), "role": user.role})
    refresh_token = create_refresh_token()
    store_refresh_token(user.user_id, refresh_token, db)
    set_auth_cookies(response, token, refresh_token)

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email).first()

    if not user or not user.password_hash or not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
            if (user is None or user.password_hash)
            else "This account uses Google Sign-In. Please continue with Google.",
        )

    if user.role == "banned":
        raise HTTPException(status_code=403, detail="Account banned")

    user.is_online = True
    user.last_seen = datetime.utcnow()
    db.commit()
    db.refresh(user)

    token         = create_access_token({"sub": str(user.user_id), "role": user.role})
    refresh_token = create_refresh_token()
    store_refresh_token(user.user_id, refresh_token, db)
    set_auth_cookies(response, token, refresh_token)

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


@router.post("/google", response_model=TokenResponse)
def google_login(body: GoogleAuthRequest, response: Response, db: Session = Depends(get_db)):
    try:
        id_info = id_token.verify_oauth2_token(
            body.credential,
            google_requests.Request(),
            os.getenv("GOOGLE_CLIENT_ID"),
        )
    except ValueError as e:
        raise HTTPException(status_code=401, detail=f"Invalid Google token: {e}")

    email = id_info.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="No email in Google token")

    user = db.query(User).filter(User.email == email).first()

    if not user:
        base_username = id_info.get("name", email.split("@")[0]).replace(" ", "_")
        username = base_username
        counter  = 1
        while db.query(User).filter(User.username == username).first():
            username = f"{base_username}_{counter}"
            counter += 1

        user = User(
            username      = username,
            email         = email,
            password_hash = None,
            profile_pic   = id_info.get("picture"),
            role          = "user",
            account_type  = "personal",
            is_online     = True,
            last_seen     = datetime.utcnow(),
            is_verified   = bool(id_info.get("email_verified", False)),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        if user.role == "banned":
            raise HTTPException(status_code=403, detail="Account banned")
        user.is_online = True
        user.last_seen = datetime.utcnow()
        db.commit()
        db.refresh(user)

    token         = create_access_token({"sub": str(user.user_id), "role": user.role})
    refresh_token = create_refresh_token()
    store_refresh_token(user.user_id, refresh_token, db)
    set_auth_cookies(response, token, refresh_token)

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    result = {
        "user_id":        current_user.user_id,
        "username":       current_user.username,
        "email":          current_user.email,
        "role":           current_user.role,
        "avatar":         current_user.avatar or current_user.profile_pic,
        "profile_pic":    current_user.profile_pic,
        "bio":            current_user.bio,
        "is_online":      current_user.is_online,
        "last_seen":      current_user.last_seen,
        "is_verified":    current_user.is_verified,
        "created_at":     current_user.created_at,
        "notif_sound":    getattr(current_user, "notif_sound",    True),
        "notif_previews": getattr(current_user, "notif_previews", True),
        "read_receipts":  getattr(current_user, "read_receipts",  True),
    }
    if current_user.role == "business" and current_user.business:
        b = current_user.business
        result["business"] = {
            "business_id":   b.business_id,
            "business_name": b.business_name,
            "category":      b.category,
            "logo":          b.logo,
            "is_verified":   b.is_verified,
        }
    return result


@router.post("/logout")
def logout(response: Response, current_user: User = Depends(get_current_user),
           db: Session = Depends(get_db)):
    current_user.is_online = False
    current_user.last_seen = datetime.utcnow()
    db.commit()
    response.delete_cookie("access_token",  path="/")
    response.delete_cookie("refresh_token", path="/auth/refresh")
    return {"message": "Logged out successfully"}


@router.post("/refresh", response_model=TokenResponse)
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=401, detail="No refresh token")

    rt_record = verify_refresh_token(refresh_token, db)
    user = db.query(User).filter(User.user_id == rt_record.user_id).first()
    if not user or user.role == "banned":
        raise HTTPException(status_code=401, detail="Invalid session")

    new_access_token  = create_access_token({"sub": str(user.user_id), "role": user.role})
    new_refresh_token = create_refresh_token()
    store_refresh_token(user.user_id, new_refresh_token, db)

    rt_record.is_revoked = True
    db.commit()

    set_auth_cookies(response, new_access_token, new_refresh_token)

    return TokenResponse(
        access_token=new_access_token,
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


@router.get("/token")
def get_socket_token(current_user: User = Depends(get_current_user)):
    token = create_access_token({"sub": str(current_user.user_id), "role": current_user.role})
    return {"access_token": token}