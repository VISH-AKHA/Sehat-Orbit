from typing import List, Optional
from pydantic import BaseModel, Field


class FacilityOut(BaseModel):
    id: str
    name: str
    facility_type: str
    ownership: str
    address: str
    district: str
    state: str
    pincode: Optional[str] = None
    lat: float
    lng: float
    phone: Optional[str] = None
    specialties: List[str]
    services: List[str]
    consultation_fee_inr: Optional[int] = None
    emergency_available: bool
    ambulance_available: bool
    ayushman_empanelled: bool
    tier_level: str
    rating: Optional[float] = None
    opening_hours: Optional[str] = None
    is_verified: bool
    is_demo: bool
    source_url: Optional[str] = None
    last_verified_date: Optional[str] = None
    distance_km: Optional[float] = None
    recommendation_reason: Optional[str] = None


class FacilityListResponse(BaseModel):
    items: List[FacilityOut]
    total: int
    area_type: str
    is_demo_dataset: bool = True
    disclaimer: str = (
        "Demo dataset for demonstration only. Simulated doctors, fees, "
        "and availability are not verified real-time clinical listings."
    )


class FacilityFilterMeta(BaseModel):
    facility_types: List[str]
    specialties: List[str]
    services: List[str]
    districts: List[str]
    states: List[str]


class FacilityCompareRequest(BaseModel):
    facility_ids: List[str] = Field(..., min_length=2, max_length=4)
    lat: Optional[float] = None
    lng: Optional[float] = None


class FacilityCompareResponse(BaseModel):
    items: List[FacilityOut]
    total: int
    is_demo_dataset: bool = True
    disclaimer: str = (
        "Comparison uses current database records (including demo listings). "
        "Ranking and comparison never depend on paid subscriptions."
    )
