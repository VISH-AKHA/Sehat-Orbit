from typing import Literal
from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field

from app.core.security import (
    require_admin,
    require_patient_or_caregiver,
)
from app.services.business_service import (
    create_patient_guidance_session,
    get_admin_business_analytics,
    list_sponsorship_programs,
    list_subscription_plans,
    list_user_guidance_sessions,
)

router = APIRouter(tags=["Hybrid B2B2C Business Model"])


class GuidanceSessionCreateRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=150)
    area_type: Literal["rural", "urban"] = "rural"
    district: str = Field("Bhopal", min_length=2, max_length=80)
    state: str = Field("Madhya Pradesh", min_length=2, max_length=80)
    request_sponsorship: bool = False


@router.get("/business/plans")
def get_plans() -> dict:
    plans = list_subscription_plans()
    return {
        "items": plans,
        "disclaimer": (
            "Displayed subscription prices (Basic Free, ₹999/mo, ₹2,499/mo) are "
            "hypothetical testing prices, not validated market prices. Subscriptions "
            "never influence facility search rankings."
        ),
    }


@router.get("/business/sponsorships")
def get_sponsorships() -> dict:
    items = list_sponsorship_programs()
    return {"items": items}


@router.post("/guidance/sessions", status_code=201)
def create_guidance_session(
    payload: GuidanceSessionCreateRequest,
    request: Request,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return create_patient_guidance_session(
        user_id=current_user["id"],
        topic=payload.topic,
        area_type=payload.area_type,
        district=payload.district,
        state=payload.state,
        request_sponsorship=payload.request_sponsorship,
        ip_address=ip,
    )


@router.get("/guidance/sessions")
def read_own_guidance_sessions(
    current_user: dict = Depends(require_patient_or_caregiver),
) -> dict:
    items = list_user_guidance_sessions(current_user["id"])
    return {"items": items, "total": len(items)}


@router.get("/guidance/sessions/{session_id}/payment-status")
def verify_guidance_payment_status(
    session_id: str,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> dict:
    sessions = list_user_guidance_sessions(current_user["id"])
    match = next((s for s in sessions if s["id"] == session_id), None)
    if not match:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Guidance session not found")
    return {
        "session_id": match["id"],
        "fee_inr": match["fee_inr"],
        "is_sponsored": match["is_sponsored"],
        "payment_status": match["payment_status"],
        "verified_by_backend": True,
    }


@router.get("/admin/business-analytics")
def read_admin_business_analytics(
    _admin: dict = Depends(require_admin),
) -> dict:
    return get_admin_business_analytics()
