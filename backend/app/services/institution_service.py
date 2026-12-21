import json
import uuid
from datetime import datetime, timezone
from typing import List, Optional, Tuple

from fastapi import HTTPException, status

from app.core.security import hash_password, record_audit_log
from app.db.database import get_connection, init_db, row_to_facility_dict
from app.schemas.institution import (
    EnquiryCreateRequest,
    InstitutionApprovalRequest,
    InstitutionFacilityUpdateRequest,
    InstitutionRegisterRequest,
    StaffCreateRequest,
)
from app.services.auth_service import _create_session, _normalize_email
from app.services.business_service import list_subscription_plans


def _get_staff_context(user_id: str) -> Tuple[dict, str]:
    init_db()
    conn = get_connection()
    try:
        staff = conn.execute(
            """
            SELECT s.staff_role, a.*
            FROM institutional_staff s
            JOIN institutional_accounts a ON s.institutional_account_id = a.id
            WHERE s.user_id = ?
            LIMIT 1
            """,
            (user_id,),
        ).fetchone()
        if staff:
            return dict(staff), staff["staff_role"]

        acct = conn.execute(
            "SELECT * FROM institutional_accounts WHERE owner_user_id = ? LIMIT 1",
            (user_id,),
        ).fetchone()
        if acct:
            return dict(acct), "owner"
    finally:
        conn.close()

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="No institutional account associated with this user.",
    )


def register_institution(req: InstitutionRegisterRequest, ip: Optional[str]) -> dict:
    init_db()
    email = _normalize_email(req.email)
    user_id = f"instu-{uuid.uuid4().hex[:10]}"
    acct_id = f"inst-{uuid.uuid4().hex[:10]}"
    staff_id = f"stf-{uuid.uuid4().hex[:10]}"
    now = datetime.now(timezone.utc).isoformat()
    pw_hash = hash_password(req.password)

    conn = get_connection()
    try:
        if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        fac_id = req.facility_id
        if fac_id:
            fac_row = conn.execute(
                "SELECT id FROM facilities WHERE id = ?", (fac_id,)
            ).fetchone()
            if not fac_row:
                raise HTTPException(status_code=404, detail="Associated facility not found.")
        else:
            fac_id = f"fac-{uuid.uuid4().hex[:10]}"
            conn.execute(
                """
                INSERT INTO facilities (
                    id, name, facility_type, ownership, address, district, state,
                    lat, lng, phone, specialties, services,
                    emergency_available, ambulance_available, ayushman_empanelled,
                    tier_level, rating, opening_hours, is_verified, is_demo,
                    verification_status, verification_notes, submitted_by_user_id, updated_at
                ) VALUES (?, ?, ?, 'private', ?, ?, ?, 23.2599, 77.4126, ?, '[]', '["General OPD"]',
                          0, 0, 0, 'primary', 4.0, '09:00 AM - 06:00 PM', 0, 1, 'pending', '', ?, ?)
                """,
                (
                    fac_id,
                    req.organisation_name.strip(),
                    req.institution_type,
                    req.facility_address.strip(),
                    req.district.strip(),
                    req.state.strip(),
                    req.contact_phone.strip(),
                    user_id,
                    now,
                ),
            )

        conn.execute(
            """
            INSERT INTO users (id, email, password_hash, full_name, role, created_at)
            VALUES (?, ?, ?, ?, 'institution', ?)
            """,
            (user_id, email, pw_hash, req.full_name.strip(), now),
        )
        conn.execute(
            """
            INSERT INTO institutional_accounts (
                id, facility_id, owner_user_id, organisation_name,
                registration_number, contact_email, contact_phone,
                institution_type, approval_status, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'active', ?, ?)
            """,
            (
                acct_id,
                fac_id,
                user_id,
                req.organisation_name.strip(),
                req.registration_number.strip(),
                email,
                req.contact_phone.strip(),
                req.institution_type,
                now,
                now,
            ),
        )
        conn.execute(
            """
            INSERT INTO institutional_staff (id, institutional_account_id, user_id, staff_role, created_at)
            VALUES (?, ?, ?, 'owner', ?)
            """,
            (staff_id, acct_id, user_id, now),
        )
        conn.commit()
    finally:
        conn.close()

    token, expires_at = _create_session(user_id, "institution")
    record_audit_log("institution_register", "pending_admin_approval", user_id=user_id, ip_address=ip, detail=acct_id)
    return {
        "user": {
            "id": user_id,
            "email": email,
            "full_name": req.full_name.strip(),
            "role": "institution",
        },
        "institutional_account_id": acct_id,
        "facility_id": fac_id,
        "approval_status": "pending",
        "access_token": token,
        "expires_at": expires_at,
    }


def list_all_institutions() -> List[dict]:
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM institutional_accounts ORDER BY created_at DESC"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def approve_institution(
    account_id: str, payload: InstitutionApprovalRequest, admin_id: str, ip: Optional[str]
) -> dict:
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM institutional_accounts WHERE id = ?", (account_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Institutional account not found")
        conn.execute(
            "UPDATE institutional_accounts SET approval_status = ?, updated_at = ? WHERE id = ?",
            (payload.decision, now, account_id),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM institutional_accounts WHERE id = ?", (account_id,)
        ).fetchone()
    finally:
        conn.close()

    record_audit_log(
        f"admin_institution_{payload.decision}",
        "success",
        user_id=admin_id,
        ip_address=ip,
        detail=account_id,
    )
    return dict(updated)


def get_full_institution_portal(user_id: str) -> dict:
    acct, staff_role = _get_staff_context(user_id)
    conn = get_connection()
    try:
        fac = conn.execute(
            "SELECT * FROM facilities WHERE id = ?", (acct["facility_id"],)
        ).fetchone()
        sub = conn.execute(
            """
            SELECT s.*, p.code as plan_code, p.name as plan_name, p.monthly_price_inr
            FROM institutional_subscriptions s
            JOIN subscription_plans p ON s.plan_id = p.id
            WHERE s.institutional_account_id = ? AND s.status = 'active'
            ORDER BY s.created_at DESC LIMIT 1
            """,
            (acct["id"],),
        ).fetchone()
        inv_rows = conn.execute(
            "SELECT * FROM invoices WHERE institutional_account_id = ? ORDER BY issued_at DESC",
            (acct["id"],),
        ).fetchall()
        txn_rows = conn.execute(
            "SELECT * FROM payment_transactions WHERE institutional_account_id = ? ORDER BY created_at DESC",
            (acct["id"],),
        ).fetchall()
        analytics = conn.execute(
            "SELECT * FROM institutional_analytics WHERE facility_id = ? ORDER BY period_month DESC LIMIT 1",
            (acct["facility_id"],),
        ).fetchone()
    finally:
        conn.close()

    fac_dict = row_to_facility_dict(fac) if fac else None
    return {
        "linked": True,
        "staff_role": staff_role,
        "account": {
            "id": acct["id"],
            "organisation_name": acct.get("organisation_name", ""),
            "registration_number": acct.get("registration_number", ""),
            "institution_type": acct["institution_type"],
            "approval_status": acct.get("approval_status", "pending"),
            "contact_email": acct.get("contact_email", ""),
            "contact_phone": acct.get("contact_phone", ""),
        },
        "facility": fac_dict,
        "active_subscription": dict(sub) if sub else None,
        "available_plans": list_subscription_plans(),
        "invoices": [dict(r) for r in inv_rows],
        "payment_transactions": [dict(r) for r in txn_rows],
        "analytics": (
            dict(analytics)
            if analytics
            else {
                "period_month": datetime.now(timezone.utc).strftime("%Y-%m"),
                "profile_views": 0,
                "discovery_impressions": 0,
                "referral_clicks": 0,
                "top_searched_services": fac_dict["services"][:3] if fac_dict else [],
            }
        ),
    }


def update_institution_facility(
    user_id: str, payload: InstitutionFacilityUpdateRequest, ip: Optional[str]
) -> dict:
    acct, staff_role = _get_staff_context(user_id)
    if acct.get("approval_status") != "approved":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Institutional account must be approved by an administrator first.",
        )
    if staff_role not in {"owner", "manager", "editor"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient staff permissions to edit facility details.",
        )

    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM facilities WHERE id = ?", (acct["facility_id"],)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Facility not found")
        cur = row_to_facility_dict(row)
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            UPDATE facilities SET
                address = ?, phone = ?, specialties = ?, services = ?,
                consultation_fee_inr = ?, opening_hours = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                payload.address.strip() if payload.address is not None else cur["address"],
                payload.phone if payload.phone is not None else cur["phone"],
                json.dumps(payload.specialties if payload.specialties is not None else cur["specialties"]),
                json.dumps(payload.services if payload.services is not None else cur["services"]),
                payload.consultation_fee_inr if payload.consultation_fee_inr is not None else cur["consultation_fee_inr"],
                payload.opening_hours if payload.opening_hours is not None else cur["opening_hours"],
                now,
                acct["facility_id"],
            ),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM facilities WHERE id = ?", (acct["facility_id"],)
        ).fetchone()
    finally:
        conn.close()

    record_audit_log("institution_facility_update", "success", user_id=user_id, ip_address=ip, detail=acct["facility_id"])
    return row_to_facility_dict(updated)


def submit_facility_for_verification(user_id: str, ip: Optional[str]) -> dict:
    acct, staff_role = _get_staff_context(user_id)
    if acct.get("approval_status") != "approved":
        raise HTTPException(status_code=403, detail="Institution account not approved.")
    if staff_role not in {"owner", "manager"}:
        raise HTTPException(status_code=403, detail="Owner or manager role required.")

    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        # Explicitly sets is_verified=0 and submitted_by_user_id so institution can NEVER self-verify
        conn.execute(
            """
            UPDATE facilities SET
                is_verified = 0,
                verification_status = 'pending',
                submitted_by_user_id = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (user_id, now, acct["facility_id"]),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM facilities WHERE id = ?", (acct["facility_id"],)
        ).fetchone()
    finally:
        conn.close()

    record_audit_log("institution_submit_verification", "pending", user_id=user_id, ip_address=ip, detail=acct["facility_id"])
    return row_to_facility_dict(updated)


def list_institution_staff(user_id: str) -> List[dict]:
    acct, staff_role = _get_staff_context(user_id)
    if staff_role not in {"owner", "manager"}:
        raise HTTPException(status_code=403, detail="Owner or manager role required.")
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT st.id, st.staff_role, st.created_at, u.id as user_id, u.email, u.full_name
            FROM institutional_staff st
            JOIN users u ON st.user_id = u.id
            WHERE st.institutional_account_id = ?
            ORDER BY st.created_at ASC
            """,
            (acct["id"],),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def add_institution_staff(user_id: str, payload: StaffCreateRequest, ip: Optional[str]) -> dict:
    acct, staff_role = _get_staff_context(user_id)
    if acct.get("approval_status") != "approved":
        raise HTTPException(status_code=403, detail="Institution account not approved.")
    if staff_role != "owner":
        raise HTTPException(status_code=403, detail="Only the institution owner can add staff.")

    email = _normalize_email(payload.email)
    new_uid = f"staffu-{uuid.uuid4().hex[:10]}"
    staff_id = f"stf-{uuid.uuid4().hex[:10]}"
    now = datetime.now(timezone.utc).isoformat()
    pw_hash = hash_password(payload.password)

    conn = get_connection()
    try:
        if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(status_code=409, detail="Email already registered.")
        conn.execute(
            "INSERT INTO users (id, email, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, 'institution', ?)",
            (new_uid, email, pw_hash, payload.full_name.strip(), now),
        )
        conn.execute(
            "INSERT INTO institutional_staff (id, institutional_account_id, user_id, staff_role, created_at) VALUES (?, ?, ?, ?, ?)",
            (staff_id, acct["id"], new_uid, payload.staff_role, now),
        )
        conn.commit()
    finally:
        conn.close()

    record_audit_log("institution_staff_add", "success", user_id=user_id, ip_address=ip, detail=f"{email}:{payload.staff_role}")
    return {
        "id": staff_id,
        "user_id": new_uid,
        "email": email,
        "full_name": payload.full_name.strip(),
        "staff_role": payload.staff_role,
    }


def select_institution_plan(user_id: str, plan_code: str, ip: Optional[str]) -> dict:
    acct, staff_role = _get_staff_context(user_id)
    if acct.get("approval_status") != "approved":
        raise HTTPException(status_code=403, detail="Institution account not approved.")
    if staff_role != "owner":
        raise HTTPException(status_code=403, detail="Only the institution owner can manage subscriptions.")

    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        plan = conn.execute(
            "SELECT * FROM subscription_plans WHERE code = ? AND is_active = 1", (plan_code,)
        ).fetchone()
        if not plan:
            raise HTTPException(status_code=404, detail="Subscription plan not found.")

        conn.execute(
            "UPDATE institutional_subscriptions SET status = 'replaced' WHERE institutional_account_id = ? AND status = 'active'",
            (acct["id"],),
        )
        sub_id = f"sub-{uuid.uuid4().hex[:10]}"
        conn.execute(
            """
            INSERT INTO institutional_subscriptions (id, institutional_account_id, plan_id, status, starts_at, created_at)
            VALUES (?, ?, ?, 'active', ?, ?)
            """,
            (sub_id, acct["id"], plan["id"], now, now),
        )
        inv_id = f"inv-{uuid.uuid4().hex[:10]}"
        inv_num = f"SO-{uuid.uuid4().hex[:6].upper()}"
        conn.execute(
            """
            INSERT INTO invoices (id, institutional_account_id, subscription_id, invoice_number, amount_inr, status, issued_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                inv_id,
                acct["id"],
                sub_id,
                inv_num,
                plan["monthly_price_inr"],
                "free" if plan["monthly_price_inr"] == 0 else "pending_integration",
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()

    record_audit_log("institution_plan_select", "success", user_id=user_id, ip_address=ip, detail=plan_code)
    return {"subscription_id": sub_id, "plan_code": plan_code, "monthly_price_inr": plan["monthly_price_inr"]}


def create_facility_enquiry(facility_id: str, payload: EnquiryCreateRequest) -> dict:
    init_db()
    enq_id = f"enq-{uuid.uuid4().hex[:10]}"
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        if not conn.execute("SELECT id FROM facilities WHERE id = ?", (facility_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Facility not found")
        conn.execute(
            """
            INSERT INTO appointment_enquiries (id, facility_id, patient_name, contact_phone, preferred_date, notes, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'enquiry_received', ?)
            """,
            (
                enq_id,
                facility_id,
                payload.patient_name.strip(),
                payload.contact_phone.strip(),
                payload.preferred_date.strip(),
                payload.notes.strip(),
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return {
        "id": enq_id,
        "facility_id": facility_id,
        "status": "enquiry_received",
        "notice": "Enquiry submitted only — this is not a confirmed appointment.",
    }


def list_institution_enquiries(user_id: str) -> List[dict]:
    acct, staff_role = _get_staff_context(user_id)
    if staff_role not in {"owner", "manager"}:
        raise HTTPException(status_code=403, detail="Owner or manager role required.")
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM appointment_enquiries WHERE facility_id = ? ORDER BY created_at DESC",
            (acct["facility_id"],),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def update_enquiry_status(user_id: str, enquiry_id: str, new_status: str) -> dict:
    acct, staff_role = _get_staff_context(user_id)
    if staff_role not in {"owner", "manager"}:
        raise HTTPException(status_code=403, detail="Owner or manager role required.")
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM appointment_enquiries WHERE id = ? AND facility_id = ?",
            (enquiry_id, acct["facility_id"]),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Enquiry not found.")
        conn.execute(
            "UPDATE appointment_enquiries SET status = ? WHERE id = ?",
            (new_status, enquiry_id),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM appointment_enquiries WHERE id = ?", (enquiry_id,)
        ).fetchone()
        return dict(updated)
    finally:
        conn.close()


def record_facility_engagement(facility_ids: List[str], metric: str) -> None:
    """Increment strictly aggregated institutional engagement counters (no patient PII)."""
    if not facility_ids or metric not in {
        "profile_views",
        "discovery_impressions",
        "referral_clicks",
    }:
        return
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    period = datetime.now(timezone.utc).strftime("%Y-%m")
    conn = get_connection()
    try:
        for fid in facility_ids:
            existing = conn.execute(
                "SELECT id FROM institutional_analytics WHERE facility_id = ? AND period_month = ?",
                (fid, period),
            ).fetchone()
            if existing:
                conn.execute(
                    f"UPDATE institutional_analytics SET {metric} = {metric} + 1, updated_at = ? WHERE id = ?",
                    (now, existing["id"]),
                )
            else:
                cols = {
                    "profile_views": 1 if metric == "profile_views" else 0,
                    "discovery_impressions": 1 if metric == "discovery_impressions" else 0,
                    "referral_clicks": 1 if metric == "referral_clicks" else 0,
                }
                conn.execute(
                    """
                    INSERT INTO institutional_analytics (
                        id, facility_id, period_month, profile_views, discovery_impressions, referral_clicks, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        f"ana-{uuid.uuid4().hex[:10]}",
                        fid,
                        period,
                        cols["profile_views"],
                        cols["discovery_impressions"],
                        cols["referral_clicks"],
                        now,
                    ),
                )
        conn.commit()
    except Exception:
        pass
    finally:
        conn.close()
