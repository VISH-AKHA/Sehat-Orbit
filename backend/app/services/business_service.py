import json
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import HTTPException, status

from app.core.security import record_audit_log
from app.db.database import get_connection, init_db, row_to_facility_dict
from app.services.facility_service import search_facilities
from app.services.referral_service import suggest_referral
from app.services.scheme_service import list_schemes
from app.schemas.referral_planner import ReferralSuggestRequest


def list_subscription_plans() -> List[dict]:
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM subscription_plans WHERE is_active = 1 ORDER BY monthly_price_inr ASC"
        ).fetchall()
        return [
            {
                "id": r["id"],
                "code": r["code"],
                "name": r["name"],
                "monthly_price_inr": r["monthly_price_inr"],
                "features": json.loads(r["features"]),
                "is_hypothetical_pricing": bool(r["is_hypothetical_pricing"]),
            }
            for r in rows
        ]
    finally:
        conn.close()


def list_sponsorship_programs() -> List[dict]:
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM sponsored_access_programs WHERE is_active = 1"
        ).fetchall()
        return [
            {
                "id": r["id"],
                "name": r["name"],
                "sponsor_type": r["sponsor_type"],
                "remaining_quota": max(0, r["total_quota"] - r["used_quota"]),
                "is_active": bool(r["is_active"]),
            }
            for r in rows
        ]
    finally:
        conn.close()


def create_patient_guidance_session(
    user_id: str,
    topic: str,
    area_type: str,
    district: str,
    state: str,
    request_sponsorship: bool,
    ip_address: Optional[str],
) -> dict:
    init_db()
    session_id = f"guid-{uuid.uuid4().hex[:10]}"
    now = datetime.now(timezone.utc).isoformat()

    # Ground guidance in existing ethical discovery, scheme & referral services
    facilities = search_facilities(area_type=area_type, district=district)[:3]
    schemes = list_schemes(state=state, active_only=True)[:3]
    referral = suggest_referral(
        ReferralSuggestRequest(
            required_service=topic,
            area_type=area_type,
            district=district,
            state=state,
        )
    )

    summary_payload = {
        "topic": topic,
        "recommended_facilities": [f["name"] for f in facilities],
        "relevant_schemes": [s["short_code"] for s in schemes],
        "next_pathway_stage": referral.next_pathway_stage,
        "note": (
            "Essential discovery, schemes, and emergency guidance remain free. "
            "This summary is for navigation only, not medical diagnosis."
        ),
    }

    is_sponsored = False
    sponsorship_program_id: Optional[str] = None
    fee_inr = 30
    payment_status = "pending_integration"

    conn = get_connection()
    try:
        if not request_sponsorship:
            dup = conn.execute(
                """
                SELECT id FROM patient_guidance_sessions
                WHERE user_id = ? AND LOWER(topic) = LOWER(?) AND LOWER(district) = LOWER(?)
                  AND is_sponsored = 0 AND payment_status IN ('pending_integration', 'paid')
                LIMIT 1
                """,
                (user_id, topic.strip(), district.strip()),
            ).fetchone()
            if dup:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Duplicate guidance session prevented: you already have an active session for this topic and location.",
                )
        if request_sponsorship:
            prog = conn.execute(
                "SELECT * FROM sponsored_access_programs WHERE is_active = 1 AND used_quota < total_quota LIMIT 1"
            ).fetchone()
            if not prog:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="No active sponsorship quota available at this moment.",
                )
            is_sponsored = True
            sponsorship_program_id = prog["id"]
            fee_inr = 0
            payment_status = "sponsored"
            conn.execute(
                "UPDATE sponsored_access_programs SET used_quota = used_quota + 1 WHERE id = ?",
                (prog["id"],),
            )

        conn.execute(
            """
            INSERT INTO patient_guidance_sessions (
                id, user_id, topic, area_type, district, is_sponsored,
                sponsorship_program_id, fee_inr, payment_status, summary_payload, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                session_id,
                user_id,
                topic.strip(),
                area_type,
                district.strip(),
                int(is_sponsored),
                sponsorship_program_id,
                fee_inr,
                payment_status,
                json.dumps(summary_payload),
                now,
            ),
        )

        if is_sponsored and sponsorship_program_id:
            conn.execute(
                """
                INSERT INTO sponsorship_redemptions (id, program_id, user_id, session_id, redeemed_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (f"red-{uuid.uuid4().hex[:10]}", sponsorship_program_id, user_id, session_id, now),
            )
        else:
            # Record pending payment transaction placeholder (no live payment gateway yet)
            conn.execute(
                """
                INSERT INTO payment_transactions (
                    id, user_id, transaction_type, amount_inr, currency, status, gateway_provider, created_at
                ) VALUES (?, ?, 'patient_guidance_session', ?, 'INR', 'pending_integration', 'not_configured', ?)
                """,
                (f"txn-{uuid.uuid4().hex[:10]}", user_id, fee_inr, now),
            )

        conn.commit()
    finally:
        conn.close()

    record_audit_log("guidance_session_create", "success", user_id=user_id, ip_address=ip_address, detail=session_id)
    return {
        "id": session_id,
        "topic": topic.strip(),
        "is_sponsored": is_sponsored,
        "fee_inr": fee_inr,
        "payment_status": payment_status,
        "summary": summary_payload,
        "created_at": now,
    }


def list_user_guidance_sessions(user_id: str) -> List[dict]:
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM patient_guidance_sessions WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,),
        ).fetchall()
        return [
            {
                "id": r["id"],
                "topic": r["topic"],
                "area_type": r["area_type"],
                "district": r["district"],
                "is_sponsored": bool(r["is_sponsored"]),
                "fee_inr": r["fee_inr"],
                "payment_status": r["payment_status"],
                "summary": json.loads(r["summary_payload"]),
                "created_at": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


def get_institution_portal(owner_user_id: str) -> dict:
    init_db()
    conn = get_connection()
    try:
        acct = conn.execute(
            "SELECT * FROM institutional_accounts WHERE owner_user_id = ?",
            (owner_user_id,),
        ).fetchone()
        if not acct:
            return {"linked": False, "account": None, "facility": None, "analytics": None}

        fac = conn.execute(
            "SELECT * FROM facilities WHERE id = ?", (acct["facility_id"],)
        ).fetchone()
        analytics = conn.execute(
            "SELECT * FROM institutional_analytics WHERE facility_id = ? ORDER BY period_month DESC LIMIT 1",
            (acct["facility_id"],),
        ).fetchone()
        return {
            "linked": True,
            "account": {
                "id": acct["id"],
                "institution_type": acct["institution_type"],
                "status": acct["status"],
            },
            "facility": row_to_facility_dict(fac) if fac else None,
            "analytics": (
                {
                    "period_month": analytics["period_month"],
                    "profile_views": analytics["profile_views"],
                    "discovery_impressions": analytics["discovery_impressions"],
                    "referral_clicks": analytics["referral_clicks"],
                }
                if analytics
                else {
                    "period_month": datetime.now(timezone.utc).strftime("%Y-%m"),
                    "profile_views": 0,
                    "discovery_impressions": 0,
                    "referral_clicks": 0,
                }
            ),
        }
    finally:
        conn.close()


def get_admin_business_analytics() -> dict:
    """Aggregate B2B2C metrics without ever touching patient PHI or conversations."""
    init_db()
    conn = get_connection()
    try:
        inst_count = conn.execute("SELECT COUNT(*) FROM institutional_accounts").fetchone()[0]
        active_subs = conn.execute(
            """
            SELECT s.plan_id, p.monthly_price_inr
            FROM institutional_subscriptions s
            JOIN subscription_plans p ON s.plan_id = p.id
            WHERE s.status = 'active'
            """
        ).fetchall()
        mrr_inr = sum(r["monthly_price_inr"] for r in active_subs)

        paid_sessions = conn.execute(
            "SELECT COUNT(*), COALESCE(SUM(fee_inr), 0) FROM patient_guidance_sessions WHERE is_sponsored = 0"
        ).fetchone()
        paid_verified_sessions = conn.execute(
            "SELECT COUNT(*) FROM patient_guidance_sessions WHERE is_sponsored = 0 AND payment_status = 'paid'"
        ).fetchone()[0]
        sponsored_sessions = conn.execute(
            "SELECT COUNT(*) FROM patient_guidance_sessions WHERE is_sponsored = 1"
        ).fetchone()[0]
        spons_totals = conn.execute(
            "SELECT COALESCE(SUM(total_quota), 0), COALESCE(SUM(used_quota), 0) FROM sponsored_access_programs WHERE is_active = 1"
        ).fetchone()
        paid_invoices_count = conn.execute(
            "SELECT COUNT(*) FROM invoices WHERE status = 'paid'"
        ).fetchone()[0]
        pending_invoices_count = conn.execute(
            "SELECT COUNT(*) FROM invoices WHERE status = 'pending_integration'"
        ).fetchone()[0]
        failed_payments = conn.execute(
            "SELECT COUNT(*) FROM payment_transactions WHERE status = 'failed'"
        ).fetchone()[0]

        actual_rev = conn.execute(
            "SELECT COALESCE(SUM(amount_inr), 0) FROM revenue_records WHERE is_actual = 1"
        ).fetchone()[0]
        projected_rev = conn.execute(
            "SELECT COALESCE(SUM(amount_inr), 0) FROM revenue_records WHERE is_actual = 0"
        ).fetchone()[0]
        partnership_rev = conn.execute(
            "SELECT COALESCE(SUM(amount_inr), 0) FROM revenue_records WHERE stream = 'institutional_partnership' AND is_actual = 1"
        ).fetchone()[0]
    finally:
        conn.close()

    supplementary_patient_potential_inr = paid_sessions[1]
    operational_expenses_inr = 0
    ai_api_expenses_inr = 0
    contribution_margin_inr = actual_rev - operational_expenses_inr - ai_api_expenses_inr

    return {
        "institutional_customers": inst_count,
        "active_subscriptions": len(active_subs),
        "monthly_recurring_revenue_inr": mrr_inr,
        "paid_guidance_sessions_count": paid_sessions[0],
        "paid_guidance_sessions_verified_count": paid_verified_sessions,
        "sponsored_guidance_sessions_count": sponsored_sessions,
        "sponsored_quota_total": spons_totals[0],
        "sponsored_quota_used": spons_totals[1],
        "sponsored_quota_remaining": max(0, spons_totals[0] - spons_totals[1]),
        "paid_invoices_count": paid_invoices_count,
        "pending_invoices_count": pending_invoices_count,
        "supplementary_patient_revenue_pending_inr": supplementary_patient_potential_inr,
        "partnership_revenue_actual_inr": partnership_rev,
        "payment_failures_count": failed_payments,
        "actual_revenue_inr": actual_rev,
        "projected_revenue_inr": projected_rev,
        "operational_expenses_inr": operational_expenses_inr,
        "ai_api_expenses_inr": ai_api_expenses_inr,
        "contribution_margin_inr": contribution_margin_inr,
        "disclaimer": (
            "Actual revenue is strictly separated from hypothetical/projected figures. "
            "No patient medical conversations or personal health information are used."
        ),
    }
