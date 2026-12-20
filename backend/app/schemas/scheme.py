from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class SchemeOut(BaseModel):
    id: str
    short_code: str
    name: str
    name_hi: Optional[str] = None
    level: str
    state_applicability: List[str]
    description: str
    description_hi: Optional[str] = None
    benefits_summary: str
    benefits_summary_hi: Optional[str] = None
    coverage_amount_inr: int
    eligibility_criteria: List[str]
    eligibility_rules: Dict[str, Any]
    required_documents: List[str]
    source_url: str
    application_url: str
    helpline: Optional[str] = None
    last_verified_date: str
    is_active: bool


class SchemeListResponse(BaseModel):
    items: List[SchemeOut]
    total: int
    disclaimer: str = (
        "Scheme information is for guidance only. Final eligibility and approval "
        "are determined solely by official government authorities and portals."
    )


class EligibilityCheckRequest(BaseModel):
    state: str = Field(..., min_length=2)
    area_type: str = Field("rural", pattern="^(rural|urban)$")
    age: Optional[int] = Field(None, ge=0, le=120)
    annual_income_inr: Optional[int] = Field(None, ge=0)
    has_ration_or_samagra_id: bool = False
    has_ayushman_card: bool = False
    is_pregnant_or_maternal: bool = False


class SchemeEligibilityMatch(BaseModel):
    scheme: SchemeOut
    indicative_status: str  # universal_access | likely_eligible | check_criteria
    guidance_note: str


class EligibilityCheckResponse(BaseModel):
    matches: List[SchemeEligibilityMatch]
    total: int
    disclaimer: str = (
        "Indicative guidance only — this does not guarantee scheme eligibility "
        "or claim approval. Please verify on the official portal before treatment."
    )
