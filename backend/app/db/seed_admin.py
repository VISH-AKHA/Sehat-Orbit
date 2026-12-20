import uuid
from datetime import datetime, timezone
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.database import get_connection, init_db


def seed_admin_if_empty() -> None:
    """Create a local development admin user if no admin exists yet."""
    init_db()
    settings = get_settings()
    conn = get_connection()
    try:
        count = conn.execute(
            "SELECT COUNT(*) FROM users WHERE role = 'admin'"
        ).fetchone()[0]
        if count > 0:
            return
        admin_id = f"admin-{uuid.uuid4().hex[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT OR IGNORE INTO users (id, email, password_hash, full_name, role, created_at)
            VALUES (?, ?, ?, ?, 'admin', ?)
            """,
            (
                admin_id,
                settings.admin_bootstrap_email.lower(),
                hash_password(settings.admin_bootstrap_password),
                "Sehat Orbit Admin",
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
