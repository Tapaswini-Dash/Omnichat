import socketio
from datetime import datetime
from sqlalchemy.orm import Session

from database import SessionLocal
from auth import get_user_from_token

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
    ],
)

connected_users: dict[str, int] = {}  # sid → user_id
user_sids: dict[int, str] = {}        # user_id → sid


def get_db() -> Session:
    return SessionLocal()


def _canonical_dm(user_a: int, user_b: int) -> str:
    lo, hi = sorted([int(user_a), int(user_b)])
    return f"dm_{lo}_{hi}"


def _str_room(room_id) -> str:
    return str(room_id) if room_id is not None else ""


def _parse_dm_room(room_id: str, sender_id: int):
    suffix = room_id.replace("dm_", "")
    parts  = suffix.split("_")
    if len(parts) == 2:
        id_a, id_b  = int(parts[0]), int(parts[1])
        receiver_id = id_b if id_a == sender_id else id_a
    else:
        receiver_id = int(parts[0])
    return receiver_id, _canonical_dm(sender_id, receiver_id)


def _get_group_rooms(user_id: int, db: Session) -> list[str]:
    from models import GroupMember
    memberships = db.query(GroupMember).filter(GroupMember.user_id == user_id).all()
    return [f"group_{m.group_id}" for m in memberships]


# ── Connect ───────────────────────────────────────────────────────────────────
@sio.event
async def connect(sid, environ, auth):
    token = None
    if auth and isinstance(auth, dict):
        token = auth.get("token")
    if not token:
        qs = environ.get("QUERY_STRING", "")
        for part in qs.split("&"):
            if part.startswith("token="):
                token = part[6:]
                break
    if not token:
        await sio.disconnect(sid)
        return False

    db = get_db()
    try:
        user = get_user_from_token(token, db)
        if not user:
            await sio.disconnect(sid)
            return False

        user.is_online = True
        user.last_seen = datetime.utcnow()
        db.commit()

        connected_users[sid]    = user.user_id
        user_sids[user.user_id] = sid

        await sio.enter_room(sid, f"user_{user.user_id}")
        for room in _get_group_rooms(user.user_id, db):
            await sio.enter_room(sid, room)

        # Tell everyone else this user just came online
        await sio.emit(
            "user_online",
            {"user_id": user.user_id, "username": user.username},
            skip_sid=sid,
        )

        # FIX: Tell the newly connected user who is ALREADY online
        # Without this, if Alice was online before Bob connected,
        # Bob never receives Alice's user_online event and she shows "Offline"
        from models import User as UserModel
        already_online = []
        for online_uid in list(user_sids.keys()):
            if online_uid == user.user_id:
                continue
            online_user = db.query(UserModel).filter(UserModel.user_id == online_uid).first()
            if online_user:
                already_online.append({
                    "user_id":  online_user.user_id,
                    "username": online_user.username,
                })
        if already_online:
            await sio.emit("online_users_list", already_online, to=sid)

        print(f"✅ Connected: {user.username} (sid={sid}, user_id={user.user_id})")
    finally:
        db.close()


# ── Disconnect ────────────────────────────────────────────────────────────────
@sio.event
async def disconnect(sid):
    user_id = connected_users.pop(sid, None)
    if not user_id:
        return
    user_sids.pop(user_id, None)
    db = get_db()
    try:
        from models import User
        user = db.query(User).filter(User.user_id == user_id).first()
        if user:
            user.is_online = False
            user.last_seen = datetime.utcnow()
            db.commit()
            await sio.emit("user_offline", {"user_id": user_id})
            print(f"❌ Disconnected: {user.username}")
    finally:
        db.close()


# ── Join Room ─────────────────────────────────────────────────────────────────
@sio.event
async def join_room(sid, data):
    user_id = connected_users.get(sid)
    if not user_id:
        return
    raw_room = _str_room(data.get("room_id", ""))
    if not raw_room:
        return
    if raw_room.startswith("dm_"):
        _, room_id = _parse_dm_room(raw_room, user_id)
    else:
        room_id = raw_room
    await sio.enter_room(sid, room_id)
    await sio.emit("room_joined", {"room_id": room_id}, to=sid)
    print(f"🚪 {user_id} joined room: {room_id}")


# ── Leave Room ────────────────────────────────────────────────────────────────
@sio.event
async def leave_room(sid, data):
    user_id  = connected_users.get(sid)
    raw_room = _str_room(data.get("room_id", ""))
    if not raw_room:
        return
    if raw_room.startswith("dm_") and user_id:
        _, room_id = _parse_dm_room(raw_room, user_id)
    else:
        room_id = raw_room
    await sio.leave_room(sid, room_id)


# ── Send Message ──────────────────────────────────────────────────────────────
@sio.event
async def send_message(sid, data):
    user_id = connected_users.get(sid)
    if not user_id:
        return
    db = get_db()
    try:
        from models import User, Message
        raw_room    = _str_room(data.get("room_id", ""))
        content     = data.get("content", "")
        msg_type    = data.get("msg_type", "text")
        file_url    = data.get("file_url")
        reply_to_id = data.get("reply_to_id")

        receiver_id = None
        group_id    = None
        room_id     = raw_room

        if raw_room.startswith("dm_"):
            receiver_id, room_id = _parse_dm_room(raw_room, user_id)
        elif raw_room.startswith("group_"):
            group_id = int(raw_room.replace("group_", ""))

        print(f"📨 send_message: user={user_id} → room={room_id} content='{content[:40]}'")

        msg = Message(
            sender_id=user_id, receiver_id=receiver_id,
            content=content, msg_type=msg_type,
            file_url=file_url, reply_to_id=reply_to_id,
            group_id=group_id, timestamp=datetime.utcnow(),
            is_read=False, is_deleted=False, is_edited=False,
        )
        db.add(msg)
        db.commit()
        db.refresh(msg)


        sender = db.query(User).filter(User.user_id == user_id).first()
        if sender:
            sender.last_seen = datetime.utcnow()
            db.commit()
        payload = {
            "msg_id":      msg.msg_id,
            "sender_id":   user_id,
            "sender_name": sender.username if sender else "",
            "sender_pic":  sender.profile_pic if sender else None,
            "receiver_id": receiver_id,
            "group_id":    group_id,
            "room_id":     room_id,
            "content":     content,
            "msg_type":    msg_type,
            "file_url":    file_url,
            "reply_to_id": reply_to_id,
            "timestamp":   msg.timestamp.isoformat(),
            "is_read":     False,
            "is_edited":   False,
            "is_deleted":  False,
        }
        await sio.emit("new_message", payload, room=room_id)
        print(f"✅ Emitted new_message to room={room_id}")
    except Exception as e:
        import traceback
        print(f"[send_message error] {e}")
        traceback.print_exc()
    finally:
        db.close()


# ── Typing ────────────────────────────────────────────────────────────────────
@sio.event
async def typing(sid, data):
    user_id = connected_users.get(sid)
    if not user_id:
        return
    db = get_db()
    try:
        from models import User
        user     = db.query(User).filter(User.user_id == user_id).first()
        raw_room = _str_room(data.get("room_id", ""))
        if raw_room.startswith("dm_"):
            _, room_id = _parse_dm_room(raw_room, user_id)
        else:
            room_id = raw_room
        await sio.emit(
            "user_typing",
            {"user_id": user_id, "username": user.username if user else "",
             "room_id": room_id, "is_typing": data.get("is_typing", False)},
            room=room_id, skip_sid=sid,
        )
    finally:
        db.close()


# ── Reaction ──────────────────────────────────────────────────────────────────
@sio.event
async def react(sid, data):
    user_id = connected_users.get(sid)
    if not user_id:
        return
    db = get_db()
    try:
        from models import Reaction
        msg_id   = data.get("msg_id")
        emoji    = data.get("emoji")
        raw_room = _str_room(data.get("room_id", ""))
        if raw_room.startswith("dm_"):
            _, room_id = _parse_dm_room(raw_room, user_id)
        else:
            room_id = raw_room
        existing = db.query(Reaction).filter(
            Reaction.message_id == msg_id,
            Reaction.user_id    == user_id,
            Reaction.emoji      == emoji,
        ).first()
        if existing:
            db.delete(existing); db.commit(); action = "removed"
        else:
            db.add(Reaction(message_id=msg_id, user_id=user_id, emoji=emoji))
            db.commit(); action = "added"
        await sio.emit(
            "reaction_added",
            {"msg_id": msg_id, "emoji": emoji, "user_id": user_id,
             "action": action, "room_id": room_id},
            room=room_id,
        )
    finally:
        db.close()


# ── Read Receipt ──────────────────────────────────────────────────────────────
@sio.event
async def read_receipt(sid, data):
    user_id = connected_users.get(sid)
    if not user_id:
        return
    db = get_db()
    try:
        from models import Message
        raw_room      = _str_room(data.get("room_id", ""))
        other_user_id = data.get("other_user_id")
        if raw_room.startswith("dm_"):
            _, room_id = _parse_dm_room(raw_room, user_id)
        else:
            room_id = raw_room
        if room_id.startswith("dm_") and other_user_id:
            db.query(Message).filter(
                Message.sender_id   == other_user_id,
                Message.receiver_id == user_id,
                Message.is_read     == False,
                Message.group_id    == None,
            ).update({"is_read": True})
            db.commit()
        await sio.emit(
            "messages_read",
            {"room_id": room_id, "read_by": user_id},
            room=room_id, skip_sid=sid,
        )
    finally:
        db.close()


# ── AI Message ────────────────────────────────────────────────────────────────
@sio.event
async def ai_message(sid, data):
    user_id = connected_users.get(sid)
    if not user_id:
        return
    prompt   = data.get("prompt", "")
    raw_room = _str_room(data.get("room_id", ""))
    if raw_room.startswith("dm_"):
        _, room_id = _parse_dm_room(raw_room, user_id)
    else:
        room_id = raw_room
    try:
        import anthropic, os
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            await sio.emit("ai_response", {"room_id": room_id, "content": "⚠️ Add ANTHROPIC_API_KEY to .env", "done": True}, to=sid)
            return
        client = anthropic.Anthropic(api_key=api_key)
        with client.messages.stream(
            model="claude-sonnet-4-20250514", max_tokens=1024,
            messages=[{"role": "user", "content": prompt}],
            system="You are OmniBot, a helpful assistant inside OmniChat. Be concise and friendly.",
        ) as stream:
            full_text = ""
            for chunk in stream.text_stream:
                full_text += chunk
                await sio.emit("ai_response", {"room_id": room_id, "content": chunk, "done": False}, to=sid)
            await sio.emit("ai_response", {"room_id": room_id, "content": "", "done": True, "full": full_text}, to=sid)
    except Exception as e:
        await sio.emit("ai_response", {"room_id": room_id, "content": f"⚠️ Error: {e}", "done": True}, to=sid)


socket_app = socketio.ASGIApp(sio)