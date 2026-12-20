from fastapi import APIRouter
from app.schemas.referral_planner import (
    ReferralPathwaysResponse,
    ReferralSuggestRequest,
    ReferralSuggestResponse,
)
from app.services.referral_service import get_referral_pathways, suggest_referral

router = APIRouter(prefix="/referrals", tags=["Referral Pathways"])


@router.get("/pathways", response_model=ReferralPathwaysResponse)
def list_referral_pathways() -> ReferralPathwaysResponse:
    return get_referral_pathways()


@router.post("/suggest", response_model=ReferralSuggestResponse)
def suggest_referral_pathway(
    payload: ReferralSuggestRequest,
) -> ReferralSuggestResponse:
    return suggest_referral(payload)
