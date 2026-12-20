from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class AdminFacilityCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    facility_type: Literal[
        "hospital",
        "clinic",
        "phc",
        "chc",
        "ayushman_arogya_mandir",
        "diagnostic_centre",
        "doctor",
    ]
    ownership: Literal["government", "private", "trust"]
    address: str = Field(..., min_length=2, max_length=250)
    district: str = Field(..., min_length=2, max_length=80)
    state: str = Field(..., min_length=2, max_length=80)
    pincode: Optional[str] = Field(None, max_length=10)
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    phone: Optional[str] = Field(None, max_length=30)
    specialties: List[str] = Field(default_factory=list)
    services: List[str] = Field(default_factory=list)
    consultation_fee_inr: Optional[int] = Field(None, ge=0)
    emergency_available: bool = False
    ambulance_available: bool = False
    ayushman_empanelled: bool = False
    tier_level: Literal["primary", "secondary", "tertiary"] = "primary"
    opening_hours: str = "09:00 AM - 05:00 PM"
    is_demo: bool = True


class AdminFacilityUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=150)
    address: Optional[str] = Field(None, min_length=2, max_length=250)
    phone: Optional[str] = Field(None, max_length=30)
    specialties: Optional[List[str]] = None
    services: Optional[List[str]] = None
    consultation_fee_inr: Optional[int] = Field(None, ge=0)
    emergency_available: Optional[bool] = None
    ambulance_available: Optional[bool] = None
    ayushman_empanelled: Optional[bool] = None
    opening_hours: Optional[str] = None
    is_demo: Optional[bool] = None


class FacilityVerifyRequest(BaseModel):
    decision: Literal["verified", "rejected"]
    notes: str = Field("", max_length=300)


class AdminCostCreate(BaseModel):
    procedure_name: str = Field(..., min_length=2, max_length=120)
    specialty: str = Field(..., min_length=2, max_length=80)
    facility_category: Literal["government", "private"]
    city: str = Field(..., min_length=2, max_length=80)
    state: str = Field(..., min_length=2, max_length=80)
    min_cost_inr: int = Field(..., ge=0)
    max_cost_inr: int = Field(..., ge=0)
    ayushman_covered: bool = False
    source: str = Field(..., min_length=2, max_length=160)
    is_demo: bool = True


class AdminCostUpdate(BaseModel):
    min_cost_inr: Optional[int] = Field(None, ge=0)
    max_cost_inr: Optional[int] = Field(None, ge=0)
    ayushman_covered: Optional[bool] = None
    source: Optional[str] = None
    last_verified_date: Optional[str] = None
    is_demo: Optional[bool] = None


class AdminSchemeUpdate(BaseModel):
    benefits_summary: Optional[str] = None
    helpline: Optional[str] = None
    source_url: Optional[str] = None
    application_url: Optional[str] = None
    last_verified_date: Optional[str] = None
    is_active: Optional[bool] = None


class DemoToggleRequest(BaseModel):
    target_type: Literal["facility", "cost"]
    target_id: str
    is_demo: bool


class RoleUpdateRequest(BaseModel):
    role: Literal["patient", "caregiver", "admin"]
