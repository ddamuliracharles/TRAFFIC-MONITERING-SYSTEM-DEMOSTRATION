"""Create a default admin user if none exist. Run after alembic upgrade head."""
import asyncio
import os
import sys

# Add parent so we can import app
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.security import hash_password
from app.db.session import async_session_maker


async def main():
    async with async_session_maker() as session:
        r = await session.execute(text("SELECT COUNT(*) AS n FROM users"))
        if (r.scalar() or 0) > 0:
            print("Users exist, skipping seed.")
            return
        email = os.environ.get("UGIS_ADMIN_EMAIL", "admin@ugis.local")
        password = os.environ.get("UGIS_ADMIN_PASSWORD", "admin123")
        password_hash = hash_password(password)
        await session.execute(
            text("""
                INSERT INTO users (email, password_hash, name, role, active)
                VALUES (:email, :password_hash, :name, 'System Admin', true)
            """),
            {"email": email, "password_hash": password_hash, "name": "Admin"},
        )
        await session.commit()
        print(f"Created admin user: {email}")


if __name__ == "__main__":
    asyncio.run(main())
