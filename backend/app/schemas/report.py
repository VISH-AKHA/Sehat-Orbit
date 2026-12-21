from typing import List, Optional
from pydantic import BaseModel, Field


class ExtractedTestItem(BaseModel):
    test_name: str
    value: str
    unit: str = ""


class MedicalReportOut(BaseModel):
    id: str
    user_id: str
    original_filename: str
    mime_type: str
    file_size_bytes: int
    consent_accepted: bool
    report_date: Optional[str] = None
    extracted_tests: List[ExtractedTestItem] = Field(default_factory=list)
    follow_up_instructions: Optional[str] = None
    follow_up_date: Optional[str] = None
    summary_en: str
    summary_hi: str
    extraction_status: str
    created_at: str
    disclaimer: str = (
        "This analysis is for understanding your report in simple language only. "
        "It is not a medical diagnosis or prescription. Please consult a qualified doctor."
    )


class ReportReminderCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    due_at: str = Field(..., min_length=10, max_length=40)
    notes: str = Field("", max_length=240)


class ReportReviewRequest(BaseModel):
    report_date: Optional[str] = Field(None, max_length=30)
    extracted_tests: List[ExtractedTestItem] = Field(default_factory=list)
    follow_up_instructions: Optional[str] = Field(None, max_length=240)
    follow_up_date: Optional[str] = Field(None, max_length=30)
