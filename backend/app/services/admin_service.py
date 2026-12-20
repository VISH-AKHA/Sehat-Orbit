import json
import uuid
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional

from fastapi import HTTPException, status

from app.core.security import record_audit_log
from app.db.database import (
    get_connection,
    init_db,
    row_to_cost_dict,
    row_to_facility_dict,
    row_to_scheme_dict,
)
from app.schemas.admin import (
    AdminCostCreate,
    AdminCostUpdate,
    AdminFacilityCreate,
    AdminFacilityUpdate,
    AdminSchemeUpdate,
    FacilityVerifyRequest,
)


def get_admin_overview() -> dict:
    init_db()
    conn = get_connection()
    try:
        fac_rows = conn.execute("SELECT * FROM facilities").fetchall()
        cost_rows = conn.execute("SELECT * FROM procedure_costs").fetchall()
        scheme_rows = conn.execute("SELECT * FROM government_schemes").fetchall()
        user_rows = conn.execute("SELECT role FROM users").fetchall()
    finally:
        conn.close()

    facilities = [row_to_facility_dict(r) for r in fac_rows]
    costs = [row_to_cost_dict(r) for r in cost_rows]
    schemes = [row_to_scheme_dict(r) for r in scheme_rows]

    verified_count = sum(1 for f in facilities if f["is_verified"])
    unverified_count = sum(1 for f in facilities if not f["is_verified"])
    rejected_count = sum(
        1 for f in facilities if f.get("verification_status") == "rejected"
    )
    demo_facilities = sum(1 for f in facilities if f["is_demo"])
    real_facilities = len(facilities) - demo_facilities

    missing_info_facilities = [
        {
            "id": f["id"],
            "name": f["name"],
            "district": f["district"],
            "missing_fields": [
                field
                for field, cond in [
                    ("phone", not f.get("phone")),
                    ("pincode", not f.get("pincode")),
                    ("services", not f.get("services")),
                ]
                if cond
            ],
        }
        for f in facilities
        if not f.get("phone") or not f.get("pincode") or not f.get("services")
    ]

    cutoff_date = (datetime.now(timezone.utc) - timedelta(days=90)).date().isoformat()
    outdated_costs = [
        c for c in costs if (c.get("last_verified_date") or "") < cutoff_date
    ]
    missing_source_schemes = [
        s for s in schemes if not s.get("source_url") or not s.get("application_url")
    ]

    by_type: Dict[str, int] = {}
    for f in facilities:
        t = f["facility_type"]
        by_type[t] = by_type.get(t, 0) + 1

    role_counts: Dict[str, int] = {}
    for u in user_rows:
        r = u["role"]
        role_counts[r] = role_counts.get(r, 0) + 1

    records_requiring_review = [
        {
            "id": f["id"],
            "name": f["name"],
            "district": f["district"],
            "verification_status": f.get("verification_status", "pending"),
            "is_demo": f["is_demo"],
        }
        for f in facilities
        if not f["is_verified"]
    ][:20]

    return {
        "stats": {
            "total_facilities": len(facilities),
            "verified_facilities": verified_count,
            "unverified_facilities": unverified_count,
            "rejected_facilities": rejected_count,
            "demo_facilities": demo_facilities,
            "real_facilities": real_facilities,
            "total_costs": len(costs),
            "demo_costs": sum(1 for c in costs if c["is_demo"]),
            "total_schemes": len(schemes),
            "active_schemes": sum(1 for s in schemes if s["is_active"]),
            "users_by_role": role_counts,
        },
        "data_quality": {
            "unverified_facilities_count": unverified_count,
            "missing_info_facilities_count": len(missing_info_facilities),
            "missing_info_facilities": missing_info_facilities[:10],
            "outdated_costs_count": len(outdated_costs),
            "missing_source_urls_count": len(missing_source_schemes),
            "records_requiring_review": records_requiring_review,
        },
        "facilities_by_type": [
            {"facility_type": k.replace("_", " "), "count": v}
            for k, v in sorted(by_type.items())
        ],
    }


def list_admin_facilities(
    page: int = 1,
    page_size: int = 10,
    search: Optional[str] = None,
    verification_status: Optional[str] = None,
    is_demo: Optional[bool] = None,
) -> dict:
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM facilities ORDER BY name ASC").fetchall()
        items = [row_to_facility_dict(r) for r in rows]
    finally:
        conn.close()

    q = search.strip().lower() if search else None
    filtered = []
    for item in items:
        if verification_status and item.get("verification_status") != verification_status:
            continue
        if is_demo is not None and item["is_demo"] != is_demo:
            continue
        if q:
            hay = f"{item['name']} {item['district']} {item['state']} {item['facility_type']}".lower()
            if q not in hay:
                continue
        filtered.append(item)

    total = len(filtered)
    start = (page - 1) * page_size
    return {
        "items": filtered[start : start + page_size],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def create_admin_facility(
    payload: AdminFacilityCreate, admin_id: str, ip: Optional[str]
) -> dict:
    init_db()
    fac_id = f"fac-{uuid.uuid4().hex[:10]}"
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO facilities (
                id, name, facility_type, ownership, address, district, state,
                pincode, lat, lng, phone, specialties, services,
                consultation_fee_inr, emergency_available, ambulance_available,
                ayushman_empanelled, tier_level, rating, opening_hours,
                is_verified, is_demo, verification_status, verification_notes,
                submitted_by_user_id, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'pending', '', ?, ?)
            """,
            (
                fac_id,
                payload.name.strip(),
                payload.facility_type,
                payload.ownership,
                payload.address.strip(),
                payload.district.strip(),
                payload.state.strip(),
                payload.pincode,
                payload.lat,
                payload.lng,
                payload.phone,
                json.dumps(payload.specialties),
                json.dumps(payload.services),
                payload.consultation_fee_inr,
                int(payload.emergency_available),
                int(payload.ambulance_available),
                int(payload.ayushman_empanelled),
                payload.tier_level,
                4.0,
                payload.opening_hours,
                int(payload.is_demo),
                admin_id,
                now,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM facilities WHERE id = ?", (fac_id,)).fetchone()
    finally:
        conn.close()
    record_audit_log("admin_facility_create", "success", user_id=admin_id, ip_address=ip, detail=fac_id)
    return row_to_facility_dict(row)


def update_admin_facility(
    fac_id: str, payload: AdminFacilityUpdate, admin_id: str, ip: Optional[str]
) -> dict:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM facilities WHERE id = ?", (fac_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Facility not found")
        cur = row_to_facility_dict(row)
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            UPDATE facilities SET
                name = ?, address = ?, phone = ?, specialties = ?, services = ?,
                consultation_fee_inr = ?, emergency_available = ?, ambulance_available = ?,
                ayushman_empanelled = ?, opening_hours = ?, is_demo = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                payload.name.strip() if payload.name is not None else cur["name"],
                payload.address.strip() if payload.address is not None else cur["address"],
                payload.phone if payload.phone is not None else cur["phone"],
                json.dumps(payload.specialties if payload.specialties is not None else cur["specialties"]),
                json.dumps(payload.services if payload.services is not None else cur["services"]),
                payload.consultation_fee_inr if payload.consultation_fee_inr is not None else cur["consultation_fee_inr"],
                int(payload.emergency_available if payload.emergency_available is not None else cur["emergency_available"]),
                int(payload.ambulance_available if payload.ambulance_available is not None else cur["ambulance_available"]),
                int(payload.ayushman_empanelled if payload.ayushman_empanelled is not None else cur["ayushman_empanelled"]),
                payload.opening_hours if payload.opening_hours is not None else cur["opening_hours"],
                int(payload.is_demo if payload.is_demo is not None else cur["is_demo"]),
                now,
                fac_id,
            ),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM facilities WHERE id = ?", (fac_id,)).fetchone()
    finally:
        conn.close()
    record_audit_log("admin_facility_update", "success", user_id=admin_id, ip_address=ip, detail=fac_id)
    return row_to_facility_dict(updated)


def delete_admin_facility(fac_id: str, admin_id: str, ip: Optional[str]) -> None:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute("SELECT id FROM facilities WHERE id = ?", (fac_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Facility not found")
        conn.execute("DELETE FROM facilities WHERE id = ?", (fac_id,))
        conn.commit()
    finally:
        conn.close()
    record_audit_log("admin_facility_delete", "success", user_id=admin_id, ip_address=ip, detail=fac_id)


def verify_admin_facility(
    fac_id: str, payload: FacilityVerifyRequest, admin_id: str, ip: Optional[str]
) -> dict:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM facilities WHERE id = ?", (fac_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Facility not found")
        cur = row_to_facility_dict(row)
        # Never allow an institution/submitter to self-verify its own facility
        if cur.get("submitted_by_user_id") and cur["submitted_by_user_id"] == admin_id:
            record_audit_log("admin_facility_verify", "blocked_self_verify", user_id=admin_id, ip_address=ip, detail=fac_id)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Self-verification is prohibited. Another authorized administrator must verify this facility.",
            )

        is_verified = 1 if payload.decision == "verified" else 0
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            UPDATE facilities SET
                is_verified = ?,
                verification_status = ?,
                verification_notes = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (is_verified, payload.decision, payload.notes.strip(), now, fac_id),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM facilities WHERE id = ?", (fac_id,)).fetchone()
    finally:
        conn.close()
    record_audit_log(f"admin_facility_{payload.decision}", "success", user_id=admin_id, ip_address=ip, detail=fac_id)
    return row_to_facility_dict(updated)


def list_admin_costs() -> List[dict]:
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM procedure_costs ORDER BY city, procedure_name").fetchall()
        return [row_to_cost_dict(r) for r in rows]
    finally:
        conn.close()


def create_admin_cost(payload: AdminCostCreate, admin_id: str, ip: Optional[str]) -> dict:
    init_db()
    cost_id = f"cost-{uuid.uuid4().hex[:10]}"
    today = datetime.now(timezone.utc).date().isoformat()
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO procedure_costs (
                id, procedure_name, specialty, facility_category, city, state,
                min_cost_inr, max_cost_inr, ayushman_covered, source,
                last_verified_date, is_demo
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                cost_id,
                payload.procedure_name.strip(),
                payload.specialty.strip(),
                payload.facility_category,
                payload.city.strip(),
                payload.state.strip(),
                payload.min_cost_inr,
                payload.max_cost_inr,
                int(payload.ayushman_covered),
                payload.source.strip(),
                today,
                int(payload.is_demo),
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM procedure_costs WHERE id = ?", (cost_id,)).fetchone()
    finally:
        conn.close()
    record_audit_log("admin_cost_create", "success", user_id=admin_id, ip_address=ip, detail=cost_id)
    return row_to_cost_dict(row)


def update_admin_cost(cost_id: str, payload: AdminCostUpdate, admin_id: str, ip: Optional[str]) -> dict:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM procedure_costs WHERE id = ?", (cost_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Cost record not found")
        cur = row_to_cost_dict(row)
        conn.execute(
            """
            UPDATE procedure_costs SET
                min_cost_inr = ?, max_cost_inr = ?, ayushman_covered = ?,
                source = ?, last_verified_date = ?, is_demo = ?
            WHERE id = ?
            """,
            (
                payload.min_cost_inr if payload.min_cost_inr is not None else cur["min_cost_inr"],
                payload.max_cost_inr if payload.max_cost_inr is not None else cur["max_cost_inr"],
                int(payload.ayushman_covered if payload.ayushman_covered is not None else cur["ayushman_covered"]),
                payload.source if payload.source is not None else cur["source"],
                payload.last_verified_date if payload.last_verified_date is not None else cur["last_verified_date"],
                int(payload.is_demo if payload.is_demo is not None else cur["is_demo"]),
                cost_id,
            ),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM procedure_costs WHERE id = ?", (cost_id,)).fetchone()
    finally:
        conn.close()
    record_audit_log("admin_cost_update", "success", user_id=admin_id, ip_address=ip, detail=cost_id)
    return row_to_cost_dict(updated)


def update_admin_scheme(scheme_id: str, payload: AdminSchemeUpdate, admin_id: str, ip: Optional[str]) -> dict:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM government_schemes WHERE id = ?", (scheme_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Scheme not found")
        cur = row_to_scheme_dict(row)
        conn.execute(
            """
            UPDATE government_schemes SET
                benefits_summary = ?, helpline = ?, source_url = ?,
                application_url = ?, last_verified_date = ?, is_active = ?
            WHERE id = ?
            """,
            (
                payload.benefits_summary if payload.benefits_summary is not None else cur["benefits_summary"],
                payload.helpline if payload.helpline is not None else cur["helpline"],
                payload.source_url if payload.source_url is not None else cur["source_url"],
                payload.application_url if payload.application_url is not None else cur["application_url"],
                payload.last_verified_date if payload.last_verified_date is not None else cur["last_verified_date"],
                int(payload.is_active if payload.is_active is not None else cur["is_active"]),
                scheme_id,
            ),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM government_schemes WHERE id = ?", (scheme_id,)).fetchone()
    finally:
        conn.close()
    record_audit_log("admin_scheme_update", "success", user_id=admin_id, ip_address=ip, detail=scheme_id)
    return row_to_scheme_dict(updated)


def list_admin_users() -> List[dict]:
    """Return user accounts without password hashes or private medical details."""
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT id, email, full_name, role, created_at FROM users ORDER BY created_at DESC"
        ).fetchall()
        return [
            {
                "id": r["id"],
                "email": r["email"],
                "full_name": r["full_name"],
                "role": r["role"],
                "created_at": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


def update_user_role(target_user_id: str, new_role: str, admin_id: str, ip: Optional[str]) -> dict:
    if target_user_id == admin_id and new_role != "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot remove your own admin role.",
        )
    init_db()
    conn = get_connection()
    try:
        row = conn.execute("SELECT id FROM users WHERE id = ?", (target_user_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="User not found")
        conn.execute("UPDATE users SET role = ? WHERE id = ?", (new_role, target_user_id))
        conn.commit()
        updated = conn.execute(
            "SELECT id, email, full_name, role, created_at FROM users WHERE id = ?",
            (target_user_id,),
        ).fetchone()
    finally:
        conn.close()
    record_audit_log("admin_role_change", "success", user_id=admin_id, ip_address=ip, detail=f"{target_user_id}->{new_role}")
    return {
        "id": updated["id"],
        "email": updated["email"],
        "full_name": updated["full_name"],
        "role": updated["role"],
        "created_at": updated["created_at"],
    }


def get_admin_logs(limit: int = 50) -> List[dict]:
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT id, user_id, action, status, ip_address, detail, created_at FROM audit_logs ORDER BY created_at DESC LIMIT ?",
            (limit,),
        ).fetchall()
        return [
            {
                "id": r["id"],
                "user_id": r["user_id"],
                "action": r["action"],
                "status": r["status"],
                "ip_address": r["ip_address"],
                "detail": r["detail"],
                "created_at": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()
