from typing import Literal, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=8, max_length=128)
    role: Literal["patient", "caregiver"] = "patient"


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)


class AuthUserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: str


class AuthResponse(BaseModel):
    user: AuthUserOut
    access_token: str
    expires_at: str
    auth_mode: str = "local_development"
    notice: str = (
        "Local development authentication active (SQLite + signed HttpOnly session). "
        "Configure Supabase Auth keys for production."
    )


class AccessibilityPreferences(BaseModel):
    large_text: bool = False
    high_contrast: bool = False
    voice_first: bool = False


class HealthcarePreferences(BaseModel):
    prefer_government_facilities: bool = True
    has_ayushman_card: bool = False
    need_low_cost_options: bool = True
    emergency_alerts: bool = True


class PatientProfilePayload(BaseModel):
    full_name: str = Field("", max_length=100)
    age_range: Literal["", "under_18", "18_35", "36_55", "56_69", "70_plus"] = ""
    preferred_language: Literal["en", "hi", "hinglish"] = "en"
    area_type: Literal["rural", "urban"] = "rural"
    state: str = Field("", max_length=80)
    district: str = Field("", max_length=80)
    pincode: str = Field("", max_length=10)
    lat: Optional[float] = Field(None, ge=-90, le=90)
    lng: Optional[float] = Field(None, ge=-180, le=180)
    location_consent: bool = False
    accessibility_preferences: AccessibilityPreferences = Field(
        default_factory=AccessibilityPreferences
    )
    healthcare_preferences: HealthcarePreferences = Field(
        default_factory=HealthcarePreferences
    )
    consent_accepted: bool = False
    onboarding_completed: bool = False


class PatientProfileOut(PatientProfilePayload):
    user_id: str
    updated_at: str
