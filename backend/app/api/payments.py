from fastapi import APIRouter, Depends, Header, Request

from app.core.security import get_current_user
from app.schemas.payment import (
    PaymentCancelRequest,
    PaymentOrderCreateRequest,
    PaymentOrderResponse,
    PaymentVerifyRequest,
)
from app.services.payment_service import (
    cancel_or_fail_payment,
    create_payment_order,
    handle_razorpay_webhook,
    verify_payment_signature,
)

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.post("/create-order", response_model=PaymentOrderResponse, status_code=201)
def create_order(
    payload: PaymentOrderCreateRequest,
    request: Request,
    current_user: dict = Depends(get_current_user),
) -> PaymentOrderResponse:
    ip = request.client.host if request.client else "unknown"
    return PaymentOrderResponse(
        **create_payment_order(current_user["id"], current_user["role"], payload, ip)
    )


@router.post("/verify")
def verify_payment(
    payload: PaymentVerifyRequest,
    request: Request,
    current_user: dict = Depends(get_current_user),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return verify_payment_signature(current_user["id"], payload, ip)


@router.post("/{order_id}/cancel")
def cancel_payment(
    order_id: str,
    payload: PaymentCancelRequest,
    request: Request,
    current_user: dict = Depends(get_current_user),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return cancel_or_fail_payment(current_user["id"], order_id, payload.status, ip)


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str = Header("", alias="X-Razorpay-Signature"),
) -> dict:
    raw_body = await request.body()
    ip = request.client.host if request.client else "unknown"
    return handle_razorpay_webhook(raw_body, x_razorpay_signature, ip)
