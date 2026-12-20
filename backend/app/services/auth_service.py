import json
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

from fastapi import HTTPException, status

from app.core.config import get_settings
from app.core.security import (
    create_session_token,
    hash_password,
    record_audit_log,
    verify_password,
)
from app.db.database import get_connection, init_db
from app.schemas.auth import LoginRequest, PatientProfilePayload, RegisterRequest

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _normalize_email(email: str) -> str:
    cleaned = email.strip().lower()
    if not EMAIL_REGEX.match(cleaned):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please enter a valid email address.",
        )
    return cleaned


def _create_session(user_id: str, role: str) -> Tuple[str, str]:
    settings = get_settings()
    session_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    expires_at = (now + timedelta(minutes=settings.session_ttl_minutes)).isoformat()

    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO sessions (id, user_id, expires_at, revoked, created_at)
            VALUES (?, ?, ?, 0, ?)
            """,
            (session_id, user_id, expires_at, now.isoformat()),
        )
        conn.commit()
    finally:
        conn.close()

    token = create_session_token(
        user_id=user_id,
        session_id=session_id,
        role=role,
        ttl_minutes=settings.session_ttl_minutes,
    )
    return token, expires_at


def register_user(req: RegisterRequest, ip_address: Optional[str]) -> dict:
    init_db()
    email = _normalize_email(req.email)
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    pw_hash = hash_password(req.password)

    conn = get_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM users WHERE email = ?", (email,)
        ).fetchone()
        if existing:
            record_audit_log("register", "conflict", ip_address=ip_address, detail=email)
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        conn.execute(
            """
            INSERT INTO users (id, email, password_hash, full_name, role, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (user_id, email, pw_hash, req.full_name.strip(), req.role, now),
        )
        conn.execute(
            """
            INSERT INTO patient_profiles (
                user_id, full_name, preferred_language, area_type,
                accessibility_preferences, healthcare_preferences, updated_at
            ) VALUES (?, ?, 'en', 'rural', ?, ?, ?)
            """,
            (
                user_id,
                req.full_name.strip(),
                json.dumps({"large_text": False, "high_contrast": False, "voice_first": False}),
                json.dumps({
                    "prefer_government_facilities": True,
                    "has_ayushman_card": False,
                    "need_low_cost_options": True,
                    "emergency_alerts": True,
                }),
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()

    token, expires_at = _create_session(user_id, req.role)
    record_audit_log("register", "success", user_id=user_id, ip_address=ip_address)
    return {
        "user": {
            "id": user_id,
            "email": email,
            "full_name": req.full_name.strip(),
            "role": req.role,
        },
        "access_token": token,
        "expires_at": expires_at,
    }


def login_user(req: LoginRequest, ip_address: Optional[str]) -> dict:
    init_db()
    email = _normalize_email(req.email)
    conn = get_connection()
    try:
        user = conn.execute(
            "SELECT * FROM users WHERE email = ?", (email,)
        ).fetchone()
    finally:
        conn.close()

    if not user or not verify_password(req.password, user["password_hash"]):
        record_audit_log("login", "failed", ip_address=ip_address, detail=email)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token, expires_at = _create_session(user["id"], user["role"])
    record_audit_log("login", "success", user_id=user["id"], ip_address=ip_address)
    return {
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"],
        },
        "access_token": token,
        "expires_at": expires_at,
    }


def logout_session(session_id: str, user_id: str, ip_address: Optional[str]) -> None:
    conn = get_connection()
    try:
        conn.execute(
            "UPDATE sessions SET revoked = 1 WHERE id = ? AND user_id = ?",
            (session_id, user_id),
        )
        conn.commit()
    finally:
        conn.close()
    record_audit_log("logout", "success", user_id=user_id, ip_address=ip_address)


def get_patient_profile(user_id: str) -> dict:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM patient_profiles WHERE user_id = ?", (user_id,)
        ).fetchone()
    finally:
        conn.close()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found.",
        )
    return {
        "user_id": row["user_id"],
        "full_name": row["full_name"],
        "age_range": row["age_range"],
        "preferred_language": row["preferred_language"],
        "area_type": row["area_type"],
        "state": row["state"],
        "district": row["district"],
        "pincode": row["pincode"],
        "lat": row["lat"] if row["location_consent"] else None,
        "lng": row["lng"] if row["location_consent"] else None,
        "location_consent": bool(row["location_consent"]),
        "accessibility_preferences": json.loads(row["accessibility_preferences"]),
        "healthcare_preferences": json.loads(row["healthcare_preferences"]),
        "consent_accepted": bool(row["consent_accepted"]),
        "onboarding_completed": bool(row["onboarding_completed"]),
        "updated_at": row["updated_at"],
    }


def upsert_patient_profile(
    user_id: str, payload: PatientProfilePayload, ip_address: Optional[str]
) -> dict:
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    # Minimum necessary data: only store GPS coords when location_consent is explicitly true
    lat = payload.lat if payload.location_consent else None
    lng = payload.lng if payload.location_consent else None

    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO patient_profiles (
                user_id, full_name, age_range, preferred_language, area_type,
                state, district, pincode, lat, lng, location_consent,
                accessibility_preferences, healthcare_preferences,
                consent_accepted, onboarding_completed, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                full_name = excluded.full_name,
                age_range = excluded.age_range,
                preferred_language = excluded.preferred_language,
                area_type = excluded.area_type,
                state = excluded.state,
                district = excluded.district,
                pincode = excluded.pincode,
                lat = excluded.lat,
                lng = excluded.lng,
                location_consent = excluded.location_consent,
                accessibility_preferences = excluded.accessibility_preferences,
                healthcare_preferences = excluded.healthcare_preferences,
                consent_accepted = excluded.consent_accepted,
                onboarding_completed = excluded.onboarding_completed,
                updated_at = excluded.updated_at
            """,
            (
                user_id,
                payload.full_name.strip(),
                payload.age_range,
                payload.preferred_language,
                payload.area_type,
                payload.state.strip(),
                payload.district.strip(),
                payload.pincode.strip(),
                lat,
                lng,
                int(payload.location_consent),
                json.dumps(payload.accessibility_preferences.model_dump()),
                json.dumps(payload.healthcare_preferences.model_dump()),
                int(payload.consent_accepted),
                int(payload.onboarding_completed),
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()

    record_audit_log("profile_update", "success", user_id=user_id, ip_address=ip_address)
    return get_patient_profile(user_id)
