from typing import List, Optional
from pydantic import BaseModel, Field
from app.schemas.facility import FacilityOut


class ProcedureMetaItem(BaseModel):
    procedure_name: str
    specialty: str


class ProceduresMetaResponse(BaseModel):
    procedures: List[ProcedureMetaItem]
    cities: List[str]
    states: List[str]
    is_demo_dataset: bool = True


class CostEstimateRequest(BaseModel):
    procedure_name: str = Field(..., min_length=2)
    city: Optional[str] = None
    state: Optional[str] = None
    has_ayushman_card: bool = False
    area_type: str = Field("rural", pattern="^(rural|urban)$")


class CategoryCostRange(BaseModel):
    facility_category: str
    city: str
    state: str
    min_cost_inr: int
    max_cost_inr: int
    midpoint_inr: int
    ayushman_covered: bool
    source: str
    last_verified_date: str
    is_demo: bool = True


class CostBreakdownItem(BaseModel):
    component: str
    government_inr: int
    private_inr: int


class CostEstimateResponse(BaseModel):
    procedure_name: str
    specialty: str
    selected_city: str
    selected_state: str
    government_range: Optional[CategoryCostRange] = None
    private_range: Optional[CategoryCostRange] = None
    breakdown: List[CostBreakdownItem]
    scheme_guidance_note: str
    estimated_ayushman_savings_inr: Optional[int] = None
    related_facilities: List[FacilityOut]
    is_demo: bool = True
    disclaimer: str = (
        "DEMO DATA: Cost ranges are illustrative rule-based estimates, not "
        "guaranteed hospital quotes. Actual bills vary by clinical complexity."
    )
