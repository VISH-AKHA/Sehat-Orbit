from typing import List, Literal, Optional
from pydantic import BaseModel, Field
from app.schemas.facility import FacilityOut


class PathwayStage(BaseModel):
    stage_id: str
    order: int
    title: str
    facility_types: List[str]
    when_to_visit: str
    typical_services: List[str]


class ReferralPathwaysResponse(BaseModel):
    flow_summary: str
    stages: List[PathwayStage]
    emergency_notice: str
    disclaimer: str


class ReferralSuggestRequest(BaseModel):
    required_service: str = Field(..., min_length=2, max_length=120)
    current_stage: Literal[
        "village", "phc_aam", "chc", "district_hospital"
    ] = "village"
    area_type: Literal["rural", "urban"] = "rural"
    district: Optional[str] = None
    state: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    prefer_government: bool = True
    is_urgent: bool = False


class ReferralSuggestResponse(BaseModel):
    emergency_bypass: bool
    emergency_message: Optional[str] = None
    recommended_facility: Optional[FacilityOut] = None
    reason: str
    next_pathway_stage: str
    alternative_facilities: List[FacilityOut] = Field(default_factory=list)
    missing_facility_notice: Optional[str] = None
    disclaimer: str = (
        "Guidance only — this referral suggestion is not an officially confirmed "
        "hospital referral or appointment."
    )


# --- Planner Schemas ---

class AppointmentCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=120)
    facility_name: str = Field(..., min_length=2, max_length=150)
    facility_id: Optional[str] = None
    purpose: str = Field(..., min_length=2, max_length=240)
    scheduled_at: str = Field(..., min_length=10, max_length=40)


class AppointmentUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=120)
    facility_name: Optional[str] = Field(None, min_length=2, max_length=150)
    facility_id: Optional[str] = None
    purpose: Optional[str] = Field(None, min_length=2, max_length=240)
    scheduled_at: Optional[str] = Field(None, min_length=10, max_length=40)
    status: Optional[Literal["upcoming", "completed", "cancelled"]] = None


class AppointmentOut(BaseModel):
    id: str
    user_id: str
    title: str
    facility_name: str
    facility_id: Optional[str] = None
    purpose: str
    scheduled_at: str
    status: str
    created_at: str
    updated_at: str


class ReminderCreate(BaseModel):
    reminder_type: Literal[
        "personal", "diagnostic_test", "prescription_ref", "followup"
    ] = "personal"
    title: str = Field(..., min_length=2, max_length=150)
    due_at: str = Field(..., min_length=10, max_length=40)
    notes: str = Field("", max_length=240)


class ReminderUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=150)
    due_at: Optional[str] = Field(None, min_length=10, max_length=40)
    notes: Optional[str] = Field(None, max_length=240)
    is_completed: Optional[bool] = None


class ReminderOut(BaseModel):
    id: str
    user_id: str
    reminder_type: str
    title: str
    due_at: str
    notes: str
    is_completed: bool
    created_at: str
    updated_at: str


class PlannerOverviewResponse(BaseModel):
    appointments: List[AppointmentOut]
    reminders: List[ReminderOut]
    upcoming_appointments_count: int
    pending_reminders_count: int
    disclaimer: str = (
        "Personal planner reminders are for organization only. Sehat Orbit does "
        "not generate medication instructions or replace your doctor's advice."
    )
