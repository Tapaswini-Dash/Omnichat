"""
migrate_settings.py — Run ONCE to add settings columns to the users table.

Usage:
    python migrate_settings.py

Safe to run multiple times — uses IF NOT EXISTS checks.
"""
from database import engine
from sqlalchemy import text

MIGRATIONS = [
    # Notification sound (default ON)
    """
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS notif_sound   BOOLEAN NOT NULL DEFAULT TRUE;
    """,
    # Show message previews in notifications (default ON)
    """
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS notif_previews BOOLEAN NOT NULL DEFAULT TRUE;
    """,
    # Read receipts — let others see when you've read (default ON)
    """
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS read_receipts  BOOLEAN NOT NULL DEFAULT TRUE;
    """,
]

def run():
    with engine.connect() as conn:
        for sql in MIGRATIONS:
            conn.execute(text(sql.strip()))
            conn.commit()
        print("✅ Settings columns added to users table.")

if __name__ == "__main__":
    run()