"""
OmniChat seed script — creates test users, business, groups, and messages.
Run: python seed.py
"""
import sys
import os
from datetime import datetime, timezone

# Ensure the script can find the other modules in the Backend folder
sys.path.insert(0, os.path.dirname(__file__))

from database import SessionLocal, engine, Base
from models import User, Business, Group, GroupMember, Message
from auth import hash_password
from sqlalchemy.orm import configure_mappers

# Configure mappers and create tables
configure_mappers() 
Base.metadata.create_all(bind=engine)

db = SessionLocal()

def seed():
    print("🌱 Seeding OmniChat database...")

    # ── Clean existing seed data (by email) ──────────────────────────────────
    target_emails = [
        "admin@omnichat.com",
        "alice@omnichat.com",
        "bob@omnichat.com",
        "techcorp@omnichat.com",
    ]

    for email in target_emails:
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            # Delete child records first to avoid Foreign Key constraint errors
            db.query(GroupMember).filter(GroupMember.user_id == existing.user_id).delete()
            db.query(Message).filter(
                (Message.sender_id == existing.user_id) | 
                (Message.receiver_id == existing.user_id)
            ).delete(synchronize_session=False)
            db.query(Business).filter(Business.owner_id == existing.user_id).delete()
            
            # Now safe to delete the user
            db.delete(existing)
            db.commit()
            print(f"  🗑️ Cleaned old data for: {email}")

    # ── Users ─────────────────────────────────────────────────────────────────
    admin = User(
        username="Admin",
        email="admin@omnichat.com",
        password_hash=hash_password("admin123"),
        account_type="admin",
        role="admin",
        is_online=False,
        is_verified=True,
        bio="Platform administrator",
        last_seen=datetime.now(timezone.utc),
    )

    alice = User(
        username="Alice",
        email="alice@omnichat.com",
        password_hash=hash_password("user123"),
        account_type="personal",
        role="user",
        is_online=False,
        is_verified=True,
        bio="Hey there! I'm Alice 👋",
        last_seen=datetime.now(timezone.utc),
    )

    bob = User(
        username="Bob",
        email="bob@omnichat.com",
        password_hash=hash_password("user123"),
        account_type="personal",
        role="user",
        is_online=False,
        is_verified=False,
        bio="Bob here. Love coding 💻",
        last_seen=datetime.now(timezone.utc),
    )

    techcorp_user = User(
        username="TechCorp",
        email="techcorp@omnichat.com",
        password_hash=hash_password("biz123"),
        account_type="business",
        role="business",
        is_online=False,
        is_verified=False,
        bio="Official TechCorp account",
        last_seen=datetime.now(timezone.utc),
    )

    db.add_all([admin, alice, bob, techcorp_user])
    db.flush() # Flush generates the user_id for the relationships below
    print(f"  ✅ Users created: {admin.user_id}, {alice.user_id}, {bob.user_id}, {techcorp_user.user_id}")

    # ── Business ──────────────────────────────────────────────────────────────
    techcorp_biz = Business(
        owner_id=techcorp_user.user_id,
        business_name="TechCorp",
        description="We build great software products.",
        category="Technology",
        is_verified=False,
        created_at=datetime.now(timezone.utc),
    )
    db.add(techcorp_biz)
    db.flush()
    print(f"  ✅ Business created: TechCorp (id={techcorp_biz.business_id})")

    # ── Groups ────────────────────────────────────────────────────────────────
    general = Group(
        group_name="General Chat",
        created_by=admin.user_id,
        group_description="Welcome to OmniChat General Chat!",
        is_announcement_only=False,
        max_members=500,
    )
    devteam = Group(
        group_name="Dev Team",
        created_by=alice.user_id,
        group_description="Private dev team channel",
        is_announcement_only=False,
        max_members=50,
    )
    db.add_all([general, devteam])
    db.flush()
    print(f"  ✅ Groups created: {general.group_id}, {devteam.group_id}")

    # ── Group Members ─────────────────────────────────────────────────────────
    # General Chat — all users
    for uid, role in [
        (admin.user_id, "admin"),
        (alice.user_id, "member"),
        (bob.user_id, "member"),
        (techcorp_user.user_id, "member"),
    ]:
        db.add(GroupMember(
            group_id=general.group_id,
            user_id=uid,
            role=role,
            joined_at=datetime.now(timezone.utc),
        ))

    # Dev Team — alice + bob
    for uid, role in [
        (alice.user_id, "admin"),
        (bob.user_id, "member"),
    ]:
        db.add(GroupMember(
            group_id=devteam.group_id,
            user_id=uid,
            role=role,
            joined_at=datetime.now(timezone.utc),
        ))

    db.flush()
    print("  ✅ Group members added")

    # ── DM Messages (Alice ↔ Bob) ─────────────────────────────────────────────
    sample_dms = [
        (alice.user_id, bob.user_id, "Hey Bob! How's it going?"),
        (bob.user_id, alice.user_id, "Alice! All good, just coding away 😄"),
        (alice.user_id, bob.user_id, "Nice! Working on anything interesting?"),
        (bob.user_id, alice.user_id, "Building OmniChat with FastAPI 🚀"),
        (alice.user_id, bob.user_id, "That sounds awesome! I'd love to see it."),
    ]

    for sender_id, receiver_id, content in sample_dms:
        db.add(Message(
            sender_id=sender_id,
            receiver_id=receiver_id,
            content=content,
            msg_type="text",
            timestamp=datetime.now(timezone.utc),
            is_read=True,
            is_deleted=False,
            is_edited=False,
        ))

    # ── Group Messages ────────────────────────────────────────────────────────
    group_msgs = [
        (admin.user_id, general.group_id, "Welcome everyone to OmniChat! 🎉"),
        (alice.user_id, general.group_id, "Thanks! This looks amazing!"),
        (bob.user_id, general.group_id, "Glad to be here! 👋"),
    ]
    for sender_id, gid, content in group_msgs:
        db.add(Message(
            sender_id=sender_id,
            group_id=gid,
            content=content,
            msg_type="text",
            timestamp=datetime.now(timezone.utc),
            is_read=False,
            is_deleted=False,
            is_edited=False,
        ))

    db.commit()
    print("  ✅ Messages created")
    print("\n🎉 Seed complete! Test credentials:")
    print("   admin@omnichat.com    / admin123  (role: admin)")
    print("   alice@omnichat.com    / user123   (role: user)")
    print("   bob@omnichat.com      / user123   (role: user)")
    print("   techcorp@omnichat.com / biz123    (role: business)")


if __name__ == "__main__":
    try:
        seed()
    except Exception as e:
        db.rollback()
        print(f"❌ Error during seeding: {e}")
    finally:
        db.close()