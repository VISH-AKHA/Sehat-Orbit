import smtplib
from email.message import EmailMessage
from typing import Optional

from app.core.config import get_settings
from app.core.security import record_audit_log
from app.db.database import get_connection


def send_planner_email_notification(
    user_id: str,
    subject: str,
    body_text: str,
) -> dict:
    """Send a non-diagnostic appointment/reminder notification via SMTP if configured."""
    settings = get_settings()
    if not settings.smtp_host.strip() or not settings.smtp_from_email.strip():
        return {
            "sent": False,
            "status": "disabled_local_mode",
            "detail": "SMTP not configured; reminder saved locally without external email.",
        }

    conn = get_connection()
    try:
        user_row = conn.execute(
            "SELECT email, full_name FROM users WHERE id = ?", (user_id,)
        ).fetchone()
    finally:
        conn.close()

    if not user_row or not user_row["email"]:
        return {"sent": False, "status": "no_recipient", "detail": "User email unavailable."}

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from_email.strip()
    msg["To"] = user_row["email"]
    msg.set_content(body_text)

    try:
        with smtplib.SMTP(settings.smtp_host.strip(), settings.smtp_port, timeout=10) as server:
            if settings.smtp_use_tls:
                server.starttls()
            if settings.smtp_user.strip() and settings.smtp_password:
                server.login(settings.smtp_user.strip(), settings.smtp_password)
            server.send_message(msg)
        record_audit_log("planner_email_notify", "sent", user_id=user_id, detail=subject[:80])
        return {"sent": True, "status": "sent", "recipient": user_row["email"]}
    except Exception as exc:
        record_audit_log("planner_email_notify", "failed", user_id=user_id, detail=str(exc)[:120])
        return {
            "sent": False,
            "status": "smtp_error_fallback",
            "detail": "Email delivery failed; planner item remains saved.",
        }
