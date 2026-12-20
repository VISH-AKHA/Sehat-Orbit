from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class InstitutionRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=8, max_length=128)
    organisation_name: str = Field(..., min_length=2, max_length=150)
    registration_number: str = Field("", max_length=80)
    institution_type: Literal["hospital", "clinic", "diagnostic_centre"]
    contact_phone: str = Field(..., min_length=6, max_length=25)
    facility_id: Optional[str] = None
    facility_address: str = Field("MP Nagar, Bhopal", min_length=2, max_length=250)
    district: str = Field("Bhopal", min_length=2, max_length=80)
    state: str = Field("Madhya Pradesh", min_length=2, max_length=80)


class InstitutionApprovalRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    notes: str = Field("", max_length=300)


class InstitutionFacilityUpdateRequest(BaseModel):
    address: Optional[str] = Field(None, min_length=2, max_length=250)
    phone: Optional[str] = Field(None, max_length=30)
    specialties: Optional[List[str]] = None
    services: Optional[List[str]] = None
    consultation_fee_inr: Optional[int] = Field(None, ge=0)
    opening_hours: Optional[str] = Field(None, min_length=2, max_length=100)


class StaffCreateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=8, max_length=128)
    staff_role: Literal["manager", "editor", "viewer"] = "editor"


class PlanSelectRequest(BaseModel):
    plan_code: Literal["BASIC_FREE", "PRO_999", "ADV_2499"]


class EnquiryCreateRequest(BaseModel):
    patient_name: str = Field(..., min_length=2, max_length=100)
    contact_phone: str = Field(..., min_length=6, max_length=25)
    preferred_date: str = Field(..., min_length=4, max_length=40)
    notes: str = Field("", max_length=300)


class EnquiryStatusUpdate(BaseModel):
    status: Literal["enquiry_received", "contacted", "closed"]
