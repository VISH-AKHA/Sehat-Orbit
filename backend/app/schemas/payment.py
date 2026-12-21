from typing import Literal, Optional
from pydantic import BaseModel, Field


class PaymentOrderCreateRequest(BaseModel):
    target_type: Literal["patient_guidance_session", "institutional_invoice"]
    reference_id: str = Field(..., min_length=3, max_length=80)


class PaymentOrderResponse(BaseModel):
    transaction_id: str
    order_id: str
    amount_inr: int
    currency: str = "INR"
    mode: Literal["sandbox_test", "live_razorpay"]
    is_simulated: bool
    key_id: Optional[str] = None
    status: str


class PaymentVerifyRequest(BaseModel):
    order_id: str = Field(..., min_length=4, max_length=120)
    payment_id: str = Field(..., min_length=4, max_length=120)
    signature: str = Field(..., min_length=8, max_length=256)


class PaymentCancelRequest(BaseModel):
    status: Literal["cancelled", "failed"] = "cancelled"
