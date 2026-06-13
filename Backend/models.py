"""
models.py — OmniChat
SQLAlchemy ORM models. Uses Integer PKs to match your existing SERIAL columns.
New tables use Integer PKs too for consistency.
Run to create new tables:
  python -c "from models import *; from database import Base,engine; Base.metadata.create_all(engine)"
"""
from datetime import datetime
from sqlalchemy import (
    Column, String, Text, Boolean, Integer, BigInteger,
    DateTime, ForeignKey, ARRAY
)
from sqlalchemy.orm import relationship
from database import Base



# ─── EXISTING TABLE: users ──────────────────────────────────────
class User(Base):
    __tablename__ = "users"
    user_id      = Column(Integer, primary_key=True, autoincrement=True)
    username     = Column(String(50),  unique=True, nullable=False)
    email        = Column(String(100), unique=True, nullable=False, index=True)
    password_hash= Column(Text, nullable=True)
    account_type = Column(String(20), default="personal")  # personal | business
    is_online    = Column(Boolean, default=False)
    profile_pic  = Column(Text, nullable=True)
    bio          = Column(Text, default="Hey there! I am using OmniChat.")
    last_seen    = Column(DateTime, default=datetime.utcnow)
    is_verified  = Column(Boolean, default=False)
    blocked_users= Column(ARRAY(Integer), default=[])
    created_at   = Column(DateTime, default=datetime.utcnow)
    role         = Column(String(20), default="user")  # user | business | admin
    avatar       = Column(Text, nullable=True)

    # ── User settings columns (added via migrate_settings.py) ──────────────
    notif_sound    = Column(Boolean, default=True,  nullable=False, server_default="true")
    notif_previews = Column(Boolean, default=True,  nullable=False, server_default="true")
    read_receipts  = Column(Boolean, default=True,  nullable=False, server_default="true")

    # relationships
    sent_messages     = relationship("Message",      foreign_keys="Message.sender_id",   back_populates="sender")
    received_messages = relationship("Message",      foreign_keys="Message.receiver_id", back_populates="receiver")
    groups_created    = relationship("Group",        foreign_keys="Group.created_by",    back_populates="creator")
    group_memberships = relationship("GroupMember",  back_populates="user")
    security_logs     = relationship("SecurityLog",  back_populates="user")
    notifications     = relationship("Notification", back_populates="user")
    files_uploaded    = relationship("File",         back_populates="uploader")
    business          = relationship("Business",     back_populates="owner", uselist=False)
    reactions         = relationship("Reaction",     back_populates="user")


# ─── EXISTING TABLE: messages ────────────────────────────────────
class Message(Base):
    __tablename__ = "messages"
    msg_id      = Column(Integer, primary_key=True, autoincrement=True)
    sender_id   = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    receiver_id = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    content     = Column(Text, nullable=False)
    timestamp   = Column(DateTime, default=datetime.utcnow)
    is_read     = Column(Boolean, default=False)
    msg_type    = Column(String(20), default="text")  # text|image|voice|file
    file_url    = Column(Text, nullable=True)
    is_deleted  = Column(Boolean, default=False)
    reply_to_id = Column(Integer, ForeignKey("messages.msg_id"), nullable=True)
    expires_at  = Column(DateTime, nullable=True)
    group_id    = Column(Integer, ForeignKey("groups.group_id"), nullable=True)
    is_edited   = Column(Boolean, default=False)

    sender    = relationship("User",    foreign_keys=[sender_id],   back_populates="sent_messages")
    receiver  = relationship("User",    foreign_keys=[receiver_id], back_populates="received_messages")
    reply_to  = relationship("Message", remote_side="Message.msg_id", foreign_keys=[reply_to_id])
    group     = relationship("Group",   foreign_keys=[group_id],    back_populates="messages", overlaps="messages")
    reactions = relationship("Reaction", foreign_keys="Reaction.message_id", back_populates="message")
    deleted_for = Column(ARRAY(Integer), default=[])

# ─── EXISTING TABLE: groups ──────────────────────────────────────
class Group(Base):
    __tablename__ = "groups"
    group_id             = Column(Integer, primary_key=True, autoincrement=True)
    group_name           = Column(String(100), nullable=False)
    created_by           = Column(Integer, ForeignKey("users.user_id"))
    group_description    = Column(Text, nullable=True)
    group_icon           = Column(Text, nullable=True)
    is_announcement_only = Column(Boolean, default=False)
    invite_link          = Column(String(100), unique=True, nullable=True)
    max_members          = Column(Integer, default=256)
    created_at           = Column(DateTime, default=datetime.utcnow)

    creator  = relationship("User",        foreign_keys=[created_by], back_populates="groups_created")
    members  = relationship("GroupMember", back_populates="group",    cascade="all, delete-orphan")
    messages = relationship("Message",     foreign_keys="Message.group_id", back_populates="group", overlaps="group")


# ─── EXISTING TABLE: group_members ───────────────────────────────
class GroupMember(Base):
    __tablename__ = "group_members"
    group_id  = Column(Integer, ForeignKey("groups.group_id"), primary_key=True)
    user_id   = Column(Integer, ForeignKey("users.user_id"),   primary_key=True)
    joined_at = Column(DateTime, default=datetime.utcnow)
    role      = Column(String(20), default="member")  # member | admin
    is_muted  = Column(Boolean, default=False)

    group = relationship("Group", back_populates="members")
    user  = relationship("User",  back_populates="group_memberships")


# ─── EXISTING TABLE: security_logs ───────────────────────────────
class SecurityLog(Base):
    __tablename__ = "security_logs"
    log_id            = Column(Integer, primary_key=True, autoincrement=True)
    user_id           = Column(Integer, ForeignKey("users.user_id"))
    violation_type    = Column(String(50), default="unauthorized_link")
    has_final_warning = Column(Boolean, default=False)
    occurred_at       = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="security_logs")


# ─── NEW TABLE: businesses ────────────────────────────────────────
class Business(Base):
    __tablename__ = "businesses"
    business_id  = Column(Integer, primary_key=True, autoincrement=True)
    owner_id     = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    business_name= Column(String(200), nullable=False)
    description  = Column(Text, nullable=True)
    category     = Column(String(100), nullable=True)
    logo         = Column(Text, nullable=True)
    website      = Column(String(255), nullable=True)
    is_verified  = Column(Boolean, default=False)
    is_active    = Column(Boolean, default=True)
    created_at   = Column(DateTime, default=datetime.utcnow)

    owner      = relationship("User",         back_populates="business")
    channels   = relationship("Channel",      back_populates="business", cascade="all, delete-orphan")
    broadcasts = relationship("Broadcast",    back_populates="business", cascade="all, delete-orphan")
    tickets    = relationship("SupportTicket",back_populates="business")


# ─── NEW TABLE: channels ─────────────────────────────────────────
class Channel(Base):
    __tablename__ = "channels"
    channel_id  = Column(Integer, primary_key=True, autoincrement=True)
    business_id = Column(Integer, ForeignKey("businesses.business_id"), nullable=False)
    name        = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    is_private  = Column(Boolean, default=False)
    created_by  = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    created_at  = Column(DateTime, default=datetime.utcnow)

    business = relationship("Business",      back_populates="channels")
    creator  = relationship("User",          foreign_keys=[created_by])
    members  = relationship("ChannelMember", back_populates="channel", cascade="all, delete-orphan")
    messages = relationship("ChannelMessage",back_populates="channel", cascade="all, delete-orphan", order_by="ChannelMessage.created_at")


# ─── NEW TABLE: channel_members ──────────────────────────────────
class ChannelMember(Base):
    __tablename__ = "channel_members"
    channel_id  = Column(Integer, ForeignKey("channels.channel_id"), primary_key=True)
    user_id     = Column(Integer, ForeignKey("users.user_id"),       primary_key=True)
    role        = Column(String(20), default="member")
    joined_at   = Column(DateTime, default=datetime.utcnow)
    last_read_at= Column(DateTime, default=datetime.utcnow)

    channel = relationship("Channel", back_populates="members")
    user    = relationship("User")


# ─── NEW TABLE: channel_messages ─────────────────────────────────
class ChannelMessage(Base):
    __tablename__ = "channel_messages"
    msg_id      = Column(Integer, primary_key=True, autoincrement=True)
    channel_id  = Column(Integer, ForeignKey("channels.channel_id"), nullable=False)
    sender_id   = Column(Integer, ForeignKey("users.user_id"),       nullable=False)
    content     = Column(Text, nullable=True)
    msg_type    = Column(String(20), default="text")
    file_url    = Column(Text, nullable=True)
    reply_to_id = Column(Integer, ForeignKey("channel_messages.msg_id"), nullable=True)
    is_edited   = Column(Boolean, default=False)
    is_deleted  = Column(Boolean, default=False)
    created_at  = Column(DateTime, default=datetime.utcnow)

    channel  = relationship("Channel",        back_populates="messages")
    sender   = relationship("User",           foreign_keys=[sender_id])
    reply_to = relationship("ChannelMessage", remote_side="ChannelMessage.msg_id", foreign_keys=[reply_to_id])
    reactions= relationship("Reaction",       foreign_keys="Reaction.channel_msg_id", back_populates="channel_message")


# ─── NEW TABLE: reactions ─────────────────────────────────────────
class Reaction(Base):
    __tablename__ = "reactions"
    reaction_id    = Column(Integer, primary_key=True, autoincrement=True)
    message_id     = Column(Integer, ForeignKey("messages.msg_id"),         nullable=True)
    channel_msg_id = Column(Integer, ForeignKey("channel_messages.msg_id"), nullable=True)
    user_id        = Column(Integer, ForeignKey("users.user_id"),           nullable=False)
    emoji          = Column(String(10), nullable=False)
    created_at     = Column(DateTime, default=datetime.utcnow)

    message         = relationship("Message",        foreign_keys=[message_id],     back_populates="reactions")
    channel_message = relationship("ChannelMessage", foreign_keys=[channel_msg_id], back_populates="reactions")
    user            = relationship("User",           back_populates="reactions")


# ─── NEW TABLE: broadcasts ───────────────────────────────────────
class Broadcast(Base):
    __tablename__ = "broadcasts"
    broadcast_id = Column(Integer, primary_key=True, autoincrement=True)
    business_id  = Column(Integer, ForeignKey("businesses.business_id"), nullable=False)
    title        = Column(String(255), nullable=False)
    content      = Column(Text, nullable=False)
    sent_by      = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    sent_at      = Column(DateTime, default=datetime.utcnow)

    business = relationship("Business",    back_populates="broadcasts")
    sender   = relationship("User",        foreign_keys=[sent_by])
    reads    = relationship("BroadcastRead", back_populates="broadcast", cascade="all, delete-orphan")


# ─── NEW TABLE: broadcast_reads ──────────────────────────────────
class BroadcastRead(Base):
    __tablename__ = "broadcast_reads"
    broadcast_id = Column(Integer, ForeignKey("broadcasts.broadcast_id"), primary_key=True)
    user_id      = Column(Integer, ForeignKey("users.user_id"),           primary_key=True)
    read_at      = Column(DateTime, default=datetime.utcnow)

    broadcast = relationship("Broadcast", back_populates="reads")
    reader    = relationship("User")


# ─── NEW TABLE: notifications ────────────────────────────────────
class Notification(Base):
    __tablename__ = "notifications"
    notif_id     = Column(Integer, primary_key=True, autoincrement=True)
    user_id      = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    type         = Column(String(60), nullable=False)   # new_message | mention | broadcast
    title        = Column(String(255), nullable=True)
    body         = Column(Text, nullable=True)
    icon         = Column(String(10), nullable=True)
    is_read      = Column(Boolean, default=False)
    reference_id = Column(Integer, nullable=True)       # msg_id / group_id / broadcast_id
    created_at   = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")


# ─── NEW TABLE: files ────────────────────────────────────────────
class File(Base):
    __tablename__ = "files"
    file_id       = Column(Integer, primary_key=True, autoincrement=True)
    uploader_id   = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    original_name = Column(String(255), nullable=False)
    file_url      = Column(Text, nullable=False)
    file_type     = Column(String(100), nullable=True)
    file_size     = Column(BigInteger, nullable=True)
    created_at    = Column(DateTime, default=datetime.utcnow)

    uploader = relationship("User", back_populates="files_uploaded")


# ─── NEW TABLE: support_tickets ──────────────────────────────────
class SupportTicket(Base):
    __tablename__ = "support_tickets"
    ticket_id   = Column(Integer, primary_key=True, autoincrement=True)
    business_id = Column(Integer, ForeignKey("businesses.business_id"), nullable=False)
    customer_id = Column(Integer, ForeignKey("users.user_id"),          nullable=False)
    assigned_to = Column(Integer, ForeignKey("users.user_id"),          nullable=True)
    status      = Column(String(20), default="open")    # open | in_progress | resolved
    subject     = Column(String(255), nullable=True)
    created_at  = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)

    business = relationship("Business", back_populates="tickets")
    customer = relationship("User",     foreign_keys=[customer_id])
    assignee = relationship("User",     foreign_keys=[assigned_to])


class TicketMessage(Base):
    __tablename__ = "ticket_messages"
    msg_id      = Column(Integer, primary_key=True, autoincrement=True)
    ticket_id   = Column(Integer, ForeignKey("support_tickets.ticket_id"), nullable=False)
    sender_id   = Column(Integer, ForeignKey("users.user_id"),             nullable=False)
    content     = Column(Text, nullable=False)
    is_support  = Column(Boolean, default=False)   # True = business staff reply
    created_at  = Column(DateTime, default=datetime.utcnow)
 
    ticket = relationship("SupportTicket", backref="messages")
    sender = relationship("User", foreign_keys=[sender_id])
 

# ─── NEW TABLE: refresh_tokens ───────────────────────────────────
class RefreshToken(Base):
    __tablename__ = "refresh_tokens"
    id         = Column(Integer, primary_key=True, autoincrement=True)
    user_id    = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    token      = Column(String(128), unique=True, nullable=False, index=True)
    is_revoked = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime, nullable=False)

    user = relationship("User", backref="refresh_tokens")