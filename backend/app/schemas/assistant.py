from typing import List, Literal, Optional
from pydantic import BaseModel, Field
from app.schemas.facility import FacilityOut


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    language: Literal["en", "hi", "hinglish"] = "en"
    area_type: Literal["rural", "urban"] = "rural"
    district: Optional[str] = None
    state: Optional[str] = None
    history: List[ChatTurn] = Field(default_factory=list)


class AssistantChatResponse(BaseModel):
    reply: str
    language: str
    safety_status: Literal["safe", "emergency", "restricted"]
    safety_reason: str
    mode: Literal["live_llm", "demo", "demo_fallback", "safety_guard"]
    provider: str
    disclaimer: str
    suggested_facilities: List[FacilityOut] = Field(default_factory=list)
    referenced_schemes: List[str] = Field(default_factory=list)
    emergency_numbers: List[str] = Field(default_factory=list)
    follow_up_questions: List[str] = Field(default_factory=list)
    recommended_specialty: Optional[str] = None
    source_reference: Optional[str] = None
