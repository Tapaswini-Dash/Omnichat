"""
main.py  —  OmniChat Backend
Run: uvicorn main:app --reload --port 8000
"""

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import pathlib

from database import engine, Base
from models import (User, Message, Group, GroupMember, SecurityLog,
                    Business, Channel, ChannelMember, ChannelMessage,
                    Reaction, Broadcast, BroadcastRead, Notification,
                    File, SupportTicket)

Base.metadata.create_all(bind=engine)
pathlib.Path("uploads").mkdir(exist_ok=True)

from server import sio

fastapi_app = FastAPI(title="OmniChat API", version="1.0.0")

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request as StarletteRequest

class COOPMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: StarletteRequest, call_next):
        response = await call_next(request)
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin-allow-popups"
        return response
    
fastapi_app.add_middleware(COOPMiddleware)

fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)









fastapi_app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

from routers.auth     import router as auth_router
from routers.users    import router as users_router
from routers.messages import router as messages_router
from routers.rooms    import router as rooms_router
from routers.files    import router as files_router
from routers.business import router as business_router
from routers.admin    import router as admin_router

# routers/auth.py defines relative paths (/login, /me, /logout, /refresh, /token)
# prefix="/auth" makes them: /auth/login, /auth/me, /auth/logout, /auth/refresh, /auth/token
fastapi_app.include_router(auth_router, prefix="/auth")

# These routers define FULL paths internally — no prefix needed
fastapi_app.include_router(users_router)
fastapi_app.include_router(messages_router)
fastapi_app.include_router(rooms_router)
fastapi_app.include_router(files_router)

# These use relative paths — need prefix
fastapi_app.include_router(business_router)
fastapi_app.include_router(admin_router,    prefix="/admin")

@fastapi_app.get("/")
def health():
    return {"status": "ok", "app": "OmniChat API v1.0"}

app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)