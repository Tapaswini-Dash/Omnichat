"""
schemas.py — OmniChat
Pydantic v2 request/response schemas. Integer IDs throughout (matching SERIAL PKs).
"""
from __future__ import annotations
from pydantic import AliasChoices, BaseModel, EmailStr, Field, field_validator
from typing import Optional, List
from datetime import datetime


# ══════════════════════════════════════════
#  AUTH
# ══════════════════════════════════════════

class SignupRequest(BaseModel):
    name:      str = Field(validation_alias=AliasChoices("name", "username"))
    email:     EmailStr
    password:  str
    role:      str = "user"          # "user" | "business"
    # business-only (ignored for regular users)
    business_name:     Optional[str] = None
    category: Optional[str] = Field(default=None, validation_alias=AliasChoices("category", "business_category"))
    business_description: Optional[str] = None

    @field_validator("password")
    @classmethod
    def pw_length(cls, v):
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v

    @field_validator("role")
    @classmethod
    def valid_role(cls, v):
        if v not in ("user", "business"):
            raise ValueError("Role must be 'user' or 'business'")
        return v

class LoginRequest(BaseModel):
    email:    EmailStr
    password: str

class GoogleAuthRequest(BaseModel):
    credential: str

class TokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"
    user:         UserOut

    model_config = {"from_attributes": True}


# ══════════════════════════════════════════
#  USER
# ══════════════════════════════════════════

class UserOut(BaseModel):
    user_id:     int
    username:    str
    email:       str
    role:        str
    avatar:      Optional[str] = None
    profile_pic: Optional[str] = None
    bio:         Optional[str] = None
    is_online:   bool
    last_seen:   datetime
    is_verified: bool
    account_type: Optional[str] = None
    created_at:   Optional[datetime] = None
    # ── Settings fields returned to frontend ──
    notif_sound:    bool = True
    notif_previews: bool = True
    read_receipts:  bool = True

    model_config = {"from_attributes": True}

class UserPublicOut(BaseModel):
    """Minimal — used inside messages/members lists"""
    user_id:    int
    username:   str
    avatar:     Optional[str]
    profile_pic:Optional[str]
    is_verified: bool
    is_online:  bool
    role:       str

    model_config = {"from_attributes": True}

class UserUpdateRequest(BaseModel):
    # Profile fields
    username: Optional[str] = None
    bio:      Optional[str] = None
    avatar:   Optional[str] = None
    # Settings fields
    notif_sound:    Optional[bool] = None   # play sound on new message
    notif_previews: Optional[bool] = None   # show message content in notifications
    read_receipts:  Optional[bool] = None   # let others see when you've read


# ══════════════════════════════════════════
#  BUSINESS
# ══════════════════════════════════════════

class BusinessOut(BaseModel):
    business_id:  int
    owner_id:     int
    business_name:str
    description:  Optional[str]
    category:     Optional[str]
    logo:         Optional[str]
    website:      Optional[str]
    is_verified:  bool
    is_active:    bool
    created_at:   datetime

    model_config = {"from_attributes": True}

class BusinessUpdateRequest(BaseModel):
    business_name: Optional[str] = None
    description:   Optional[str] = None
    category:      Optional[str] = None
    logo:          Optional[str] = None
    website:       Optional[str] = None

class BusinessStats(BaseModel):
    total_channels:    int
    total_messages:    int
    total_members:     int
    broadcasts_sent:   int
    open_tickets:      int
    avg_response_time: Optional[float]  # minutes


# ══════════════════════════════════════════
#  MESSAGES (DM / Group)
# ══════════════════════════════════════════

class MessageCreate(BaseModel):
    content:     Optional[str] = None
    msg_type:    str = "text"
    file_url:    Optional[str] = None
    reply_to_id: Optional[int] = None
    group_id:    Optional[int] = None   # if sending to group

class MessageUpdate(BaseModel):
    content: str

class ReactionCreate(BaseModel):
    emoji: str

class ReactionOut(BaseModel):
    reaction_id: int
    user_id:     int
    emoji:       str
    user:        UserPublicOut

    model_config = {"from_attributes": True}

class MessageOut(BaseModel):
    msg_id:      int
    sender_id:   Optional[int]
    receiver_id: Optional[int]
    group_id:    Optional[int]
    content:     Optional[str]
    msg_type:    str
    file_url:    Optional[str]
    reply_to_id: Optional[int]
    is_edited:   bool
    is_deleted:  bool
    is_read:     bool
    timestamp:   datetime
    sender:      Optional[UserPublicOut]
    reactions:   List[ReactionOut] = []

    model_config = {"from_attributes": True}

class MessagePage(BaseModel):
    messages: List[MessageOut]
    total:    int
    page:     int
    per_page: int
    has_more: bool


# ══════════════════════════════════════════
#  GROUPS
# ══════════════════════════════════════════

class GroupCreate(BaseModel):
    group_name:       str
    group_description:Optional[str] = None
    member_ids:       List[int] = []
    is_announcement_only: bool = False

class GroupOut(BaseModel):
    group_id:             int
    group_name:           str
    group_description:    Optional[str]
    group_icon:           Optional[str]
    is_announcement_only: bool
    invite_link:          Optional[str]
    max_members:          int
    created_at:           datetime
    member_count:         int = 0
    unread_count:         int = 0
    last_message:         Optional[MessageOut] = None

    model_config = {"from_attributes": True}

class GroupMemberOut(BaseModel):
    user_id:  int
    group_id: int
    role:     str
    is_muted: bool
    joined_at:datetime
    user:     UserPublicOut

    model_config = {"from_attributes": True}


# ══════════════════════════════════════════
#  CHANNELS (Business)
# ══════════════════════════════════════════

class ChannelCreate(BaseModel):
    name:        str
    description: Optional[str] = None
    is_private:  bool = False
    member_ids:  List[int] = []

class ChannelOut(BaseModel):
    channel_id:  int
    business_id: int
    name:        str
    description: Optional[str]
    is_private:  bool
    created_at:  datetime
    member_count:int = 0
    unread_count:int = 0

    model_config = {"from_attributes": True}

class ChannelMessageCreate(BaseModel):
    content:     Optional[str] = None
    msg_type:    str = "text"
    file_url:    Optional[str] = None
    reply_to_id: Optional[int] = None

class ChannelMessageOut(BaseModel):
    msg_id:      int
    channel_id:  int
    sender_id:   int
    content:     Optional[str]
    msg_type:    str
    file_url:    Optional[str]
    reply_to_id: Optional[int]
    is_edited:   bool
    is_deleted:  bool
    created_at:  datetime
    sender:      Optional[UserPublicOut]
    reactions:   List[ReactionOut] = []

    model_config = {"from_attributes": True}


# ══════════════════════════════════════════
#  BROADCASTS
# ══════════════════════════════════════════

class BroadcastCreate(BaseModel):
    title:   str
    content: str

class BroadcastOut(BaseModel):
    broadcast_id:int
    business_id: int
    title:       str
    content:     str
    sent_by:     int
    sent_at:     datetime
    read_count:  int = 0
    sender:      Optional[UserPublicOut]

    model_config = {"from_attributes": True}


# ══════════════════════════════════════════
#  SUPPORT TICKETS
# ══════════════════════════════════════════

class TicketOut(BaseModel):
    ticket_id:   int
    business_id: int
    customer_id: int
    assigned_to: Optional[int]
    status:      str
    subject:     Optional[str]
    created_at:  datetime
    resolved_at: Optional[datetime]
    customer:    Optional[UserPublicOut]
    assignee:    Optional[UserPublicOut]

    model_config = {"from_attributes": True}

class TicketUpdate(BaseModel):
    status:      Optional[str] = None   # open | in_progress | resolved
    assigned_to: Optional[int] = None


# ══════════════════════════════════════════
#  NOTIFICATIONS
# ══════════════════════════════════════════

class NotificationOut(BaseModel):
    notif_id:    int
    type:        str
    title:       Optional[str]
    body:        Optional[str]
    icon:        Optional[str]
    is_read:     bool
    reference_id:Optional[int]
    created_at:  datetime

    model_config = {"from_attributes": True}


# ══════════════════════════════════════════
#  FILES
# ══════════════════════════════════════════

class FileOut(BaseModel):
    file_id:       int
    uploader_id:   int
    original_name: str
    file_url:      str
    file_type:     Optional[str]
    file_size:     Optional[int]
    created_at:    datetime

    model_config = {"from_attributes": True}


# ══════════════════════════════════════════
#  ADMIN
# ══════════════════════════════════════════

class AdminStats(BaseModel):
    total_users:          int
    total_businesses:     int
    total_groups:         int
    total_messages:       int
    online_users:         int
    new_users_today:      int
    pending_verifications:int


# ══════════════════════════════════════════
#  SOCKET PAYLOADS
# ══════════════════════════════════════════

class SocketMessage(BaseModel):
    """Payload for send_message socket event"""
    room_id:     str          # "dm_{user_id}" | "group_{group_id}" | "channel_{channel_id}"
    content:     Optional[str] = None
    msg_type:    str = "text"
    file_url:    Optional[str] = None
    reply_to_id: Optional[int] = None

class TypingPayload(BaseModel):
    room_id:   str
    is_typing: bool

class ReadReceiptPayload(BaseModel):
    room_id:       str
    last_read_msg: int    # msg_id of last read message

MessageOut.model_rebuild()
UserOut.model_rebuild()
MessageOut.model_rebuild()