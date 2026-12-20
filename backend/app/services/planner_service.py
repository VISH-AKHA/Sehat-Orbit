import uuid
from datetime import datetime, timezone
from typing import Dict

from fastapi import HTTPException, status

from app.db.database import get_connection, init_db
from app.schemas.referral_planner import (
    AppointmentCreate,
    AppointmentUpdate,
    ReminderCreate,
    ReminderUpdate,
)


def _row_to_appointment(row) -> dict:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "title": row["title"],
        "facility_name": row["facility_name"],
        "facility_id": row["facility_id"],
        "purpose": row["purpose"],
        "scheduled_at": row["scheduled_at"],
        "status": row["status"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _row_to_reminder(row) -> dict:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "reminder_type": row["reminder_type"],
        "title": row["title"],
        "due_at": row["due_at"],
        "notes": row["notes"],
        "is_completed": bool(row["is_completed"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def get_planner_overview(user_id: str) -> Dict:
    init_db()
    conn = get_connection()
    try:
        appt_rows = conn.execute(
            "SELECT * FROM appointments WHERE user_id = ? ORDER BY scheduled_at ASC",
            (user_id,),
        ).fetchall()
        rem_rows = conn.execute(
            "SELECT * FROM planner_reminders WHERE user_id = ? ORDER BY due_at ASC",
            (user_id,),
        ).fetchall()
    finally:
        conn.close()

    appointments = [_row_to_appointment(r) for r in appt_rows]
    reminders = [_row_to_reminder(r) for r in rem_rows]
    upcoming_count = sum(1 for a in appointments if a["status"] == "upcoming")
    pending_count = sum(1 for r in reminders if not r["is_completed"])

    return {
        "appointments": appointments,
        "reminders": reminders,
        "upcoming_appointments_count": upcoming_count,
        "pending_reminders_count": pending_count,
    }


def create_appointment(user_id: str, payload: AppointmentCreate) -> dict:
    init_db()
    appt_id = f"appt-{uuid.uuid4().hex[:10]}"
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO appointments (
                id, user_id, title, facility_name, facility_id,
                purpose, scheduled_at, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'upcoming', ?, ?)
            """,
            (
                appt_id,
                user_id,
                payload.title.strip(),
                payload.facility_name.strip(),
                payload.facility_id,
                payload.purpose.strip(),
                payload.scheduled_at.strip(),
                now,
                now,
            ),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM appointments WHERE id = ?", (appt_id,)
        ).fetchone()
    finally:
        conn.close()
    return _row_to_appointment(row)


def update_appointment(
    user_id: str, appointment_id: str, payload: AppointmentUpdate
) -> dict:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM appointments WHERE id = ?", (appointment_id,)
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Appointment not found",
            )
        if row["user_id"] != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to modify this appointment.",
            )

        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            UPDATE appointments SET
                title = ?,
                facility_name = ?,
                facility_id = ?,
                purpose = ?,
                scheduled_at = ?,
                status = ?,
                updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                payload.title.strip() if payload.title is not None else row["title"],
                (
                    payload.facility_name.strip()
                    if payload.facility_name is not None
                    else row["facility_name"]
                ),
                (
                    payload.facility_id
                    if payload.facility_id is not None
                    else row["facility_id"]
                ),
                payload.purpose.strip()
                if payload.purpose is not None
                else row["purpose"],
                (
                    payload.scheduled_at.strip()
                    if payload.scheduled_at is not None
                    else row["scheduled_at"]
                ),
                payload.status if payload.status is not None else row["status"],
                now,
                appointment_id,
                user_id,
            ),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM appointments WHERE id = ?", (appointment_id,)
        ).fetchone()
    finally:
        conn.close()
    return _row_to_appointment(updated)


def delete_appointment(user_id: str, appointment_id: str) -> None:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM appointments WHERE id = ?", (appointment_id,)
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Appointment not found",
            )
        if row["user_id"] != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to delete this appointment.",
            )
        conn.execute(
            "DELETE FROM appointments WHERE id = ? AND user_id = ?",
            (appointment_id, user_id),
        )
        conn.commit()
    finally:
        conn.close()


def create_reminder(user_id: str, payload: ReminderCreate) -> dict:
    init_db()
    rem_id = f"rem-{uuid.uuid4().hex[:10]}"
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO planner_reminders (
                id, user_id, reminder_type, title, due_at,
                notes, is_completed, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
            """,
            (
                rem_id,
                user_id,
                payload.reminder_type,
                payload.title.strip(),
                payload.due_at.strip(),
                payload.notes.strip(),
                now,
                now,
            ),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM planner_reminders WHERE id = ?", (rem_id,)
        ).fetchone()
    finally:
        conn.close()
    return _row_to_reminder(row)


def update_reminder(
    user_id: str, reminder_id: str, payload: ReminderUpdate
) -> dict:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM planner_reminders WHERE id = ?", (reminder_id,)
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Reminder not found",
            )
        if row["user_id"] != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to modify this reminder.",
            )

        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            UPDATE planner_reminders SET
                title = ?,
                due_at = ?,
                notes = ?,
                is_completed = ?,
                updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                payload.title.strip() if payload.title is not None else row["title"],
                payload.due_at.strip() if payload.due_at is not None else row["due_at"],
                payload.notes.strip() if payload.notes is not None else row["notes"],
                (
                    int(payload.is_completed)
                    if payload.is_completed is not None
                    else row["is_completed"]
                ),
                now,
                reminder_id,
                user_id,
            ),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM planner_reminders WHERE id = ?", (reminder_id,)
        ).fetchone()
    finally:
        conn.close()
    return _row_to_reminder(updated)
