import hashlib
import hmac
import uuid
from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import HTTPException, status

from app.core.config import get_settings
from app.core.security import record_audit_log
from app.db.database import get_connection, init_db
from app.schemas.payment import (
    PaymentOrderCreateRequest,
    PaymentVerifyRequest,
)

SANDBOX_SIGNING_SECRET = "sehat-orbit-sandbox-secret-not-for-prod"


def compute_razorpay_signature(order_id: str, payment_id: str, secret: str) -> str:
    msg = f"{order_id}|{payment_id}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def create_payment_order(
    user_id: str,
    user_role: str,
    req: PaymentOrderCreateRequest,
    ip_address: Optional[str],
) -> dict:
    init_db()
    settings = get_settings()
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        inst_acct_id: Optional[str] = None
        if req.target_type == "patient_guidance_session":
            row = conn.execute(
                "SELECT * FROM patient_guidance_sessions WHERE id = ?",
                (req.reference_id,),
            ).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Guidance session not found.")
            if row["user_id"] != user_id:
                raise HTTPException(status_code=403, detail="Unauthorized access to guidance session.")
            if row["is_sponsored"]:
                raise HTTPException(status_code=400, detail="Sponsored sessions are free (₹0) and require no payment.")
            if row["payment_status"] == "paid":
                raise HTTPException(status_code=409, detail="This guidance session is already paid.")
            amount_inr = int(row["fee_inr"])
        else:
            if user_role not in {"institution", "admin"}:
                raise HTTPException(status_code=403, detail="Institutional account required.")
            inv = conn.execute(
                """
                SELECT i.*, a.owner_user_id
                FROM invoices i
                JOIN institutional_accounts a ON i.institutional_account_id = a.id
                WHERE i.id = ?
                """,
                (req.reference_id,),
            ).fetchone()
            if not inv:
                raise HTTPException(status_code=404, detail="Invoice not found.")
            if inv["owner_user_id"] != user_id and user_role != "admin":
                raise HTTPException(status_code=403, detail="Unauthorized access to invoice.")
            if inv["status"] in {"paid", "free"}:
                raise HTTPException(status_code=409, detail="Invoice is already settled.")
            amount_inr = int(inv["amount_inr"])
            inst_acct_id = inv["institutional_account_id"]

        # Prevent duplicate open orders
        existing_paid = conn.execute(
            "SELECT id FROM payment_transactions WHERE reference_id = ? AND status = 'paid'",
            (req.reference_id,),
        ).fetchone()
        if existing_paid:
            raise HTTPException(status_code=409, detail="Duplicate payment prevented.")

        if settings.razorpay_key_id.strip().startswith("rzp_live_"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only Razorpay Test Mode (rzp_test_*) or sandbox mode is permitted.",
            )

        use_razorpay_test = (
            settings.payment_mode.lower() in {"test", "razorpay_test"}
            and settings.razorpay_key_id.strip().startswith("rzp_test_")
            and bool(settings.razorpay_key_secret.strip())
        )

        if use_razorpay_test:
            try:
                with httpx.Client(timeout=15.0) as client:
                    resp = client.post(
                        "https://api.razorpay.com/v1/orders",
                        auth=(settings.razorpay_key_id, settings.razorpay_key_secret),
                        json={
                            "amount": amount_inr * 100,
                            "currency": "INR",
                            "receipt": req.reference_id[:40],
                        },
                    )
                    resp.raise_for_status()
                    order_id = resp.json()["id"]
            except httpx.HTTPError as exc:
                record_audit_log("payment_order_create", "gateway_error", user_id=user_id, ip_address=ip_address, detail=str(exc)[:120])
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Razorpay Test gateway unreachable or rate-limited; try again.",
                )
            mode = "razorpay_test"
            provider = "razorpay_test"
            is_simulated = False
            key_id = settings.razorpay_key_id
        else:
            order_id = f"order_sbx_{uuid.uuid4().hex[:12]}"
            mode = "sandbox_test"
            provider = "razorpay_sandbox"
            is_simulated = True
            key_id = None

        txn_id = f"txn-{uuid.uuid4().hex[:10]}"
        conn.execute(
            """
            INSERT INTO payment_transactions (
                id, user_id, institutional_account_id, transaction_type, reference_id,
                amount_inr, currency, status, gateway_provider, gateway_order_id,
                is_simulated, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'INR', 'created', ?, ?, ?, ?, ?)
            """,
            (
                txn_id,
                user_id,
                inst_acct_id,
                req.target_type,
                req.reference_id,
                amount_inr,
                provider,
                order_id,
                int(is_simulated),
                now,
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()

    record_audit_log("payment_order_create", mode, user_id=user_id, ip_address=ip_address, detail=order_id)
    return {
        "transaction_id": txn_id,
        "order_id": order_id,
        "amount_inr": amount_inr,
        "currency": "INR",
        "mode": mode,
        "is_simulated": is_simulated,
        "key_id": key_id,
        "status": "created",
    }


def verify_payment_signature(
    user_id: str,
    payload: PaymentVerifyRequest,
    ip_address: Optional[str],
) -> dict:
    init_db()
    settings = get_settings()
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        txn = conn.execute(
            "SELECT * FROM payment_transactions WHERE gateway_order_id = ?",
            (payload.order_id,),
        ).fetchone()
        if not txn:
            raise HTTPException(status_code=404, detail="Payment order not found.")
        if txn["user_id"] != user_id:
            raise HTTPException(status_code=403, detail="Unauthorized payment verification.")
        if txn["status"] == "paid":
            raise HTTPException(status_code=409, detail="Payment already verified.")

        secret = (
            SANDBOX_SIGNING_SECRET
            if txn["is_simulated"]
            else settings.razorpay_key_secret
        )
        expected_sig = compute_razorpay_signature(
            payload.order_id, payload.payment_id, secret
        )
        if not hmac.compare_digest(expected_sig, payload.signature):
            conn.execute(
                "UPDATE payment_transactions SET status = 'failed', updated_at = ? WHERE id = ?",
                (now, txn["id"]),
            )
            conn.commit()
            record_audit_log("payment_verify", "invalid_signature", user_id=user_id, ip_address=ip_address, detail=payload.order_id)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid payment signature.",
            )

        conn.execute(
            """
            UPDATE payment_transactions SET
                status = 'paid',
                gateway_payment_id = ?,
                gateway_signature = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (payload.payment_id, payload.signature, now, txn["id"]),
        )

        if txn["transaction_type"] == "patient_guidance_session" and txn["reference_id"]:
            conn.execute(
                "UPDATE patient_guidance_sessions SET payment_status = 'paid' WHERE id = ?",
                (txn["reference_id"],),
            )
            stream = "patient_guidance"
        else:
            if txn["reference_id"]:
                conn.execute(
                    "UPDATE invoices SET status = 'paid' WHERE id = ?",
                    (txn["reference_id"],),
                )
            stream = "b2b_subscription"

        # Simulated/sandbox payments NEVER count as actual collected revenue (is_actual=0)
        is_actual = 0 if txn["is_simulated"] else 1
        conn.execute(
            """
            INSERT INTO revenue_records (id, stream, amount_inr, is_actual, period_month, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                f"rev-{uuid.uuid4().hex[:10]}",
                stream,
                txn["amount_inr"],
                is_actual,
                datetime.now(timezone.utc).strftime("%Y-%m"),
                f"Order {payload.order_id} ({'sandbox' if txn['is_simulated'] else 'live'})",
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()

    record_audit_log("payment_verify", "paid", user_id=user_id, ip_address=ip_address, detail=payload.order_id)
    return {
        "status": "paid",
        "order_id": payload.order_id,
        "payment_id": payload.payment_id,
        "is_simulated": bool(txn["is_simulated"]),
        "verified_by_backend": True,
    }


def cancel_or_fail_payment(
    user_id: str, order_id: str, new_status: str, ip_address: Optional[str]
) -> dict:
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        txn = conn.execute(
            "SELECT * FROM payment_transactions WHERE gateway_order_id = ?",
            (order_id,),
        ).fetchone()
        if not txn:
            raise HTTPException(status_code=404, detail="Payment order not found.")
        if txn["user_id"] != user_id:
            raise HTTPException(status_code=403, detail="Unauthorized.")
        if txn["status"] == "paid":
            raise HTTPException(status_code=409, detail="Cannot cancel an already paid transaction.")
        conn.execute(
            "UPDATE payment_transactions SET status = ?, updated_at = ? WHERE id = ?",
            (new_status, now, txn["id"]),
        )
        conn.commit()
    finally:
        conn.close()
    record_audit_log(f"payment_{new_status}", "success", user_id=user_id, ip_address=ip_address, detail=order_id)
    return {"status": new_status, "order_id": order_id}


def handle_razorpay_webhook(
    raw_body: bytes, signature: str, ip_address: Optional[str]
) -> dict:
    """Verify X-Razorpay-Signature HMAC-SHA256 and reconcile order state idempotently."""
    import json

    init_db()
    settings = get_settings()
    secret = settings.razorpay_webhook_secret.strip() or SANDBOX_SIGNING_SECRET
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    if not signature or not hmac.compare_digest(expected, signature.strip()):
        record_audit_log("payment_webhook", "invalid_signature", ip_address=ip_address)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook signature.",
        )

    try:
        event_payload = json.loads(raw_body.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Malformed webhook JSON.")

    event = event_payload.get("event", "")
    entity = (
        event_payload.get("payload", {})
        .get("payment", {})
        .get("entity", {})
    )
    order_id = entity.get("order_id") or ""
    payment_id = entity.get("id") or ""
    if not order_id:
        return {"received": True, "ignored": True, "event": event}

    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        txn = conn.execute(
            "SELECT * FROM payment_transactions WHERE gateway_order_id = ?",
            (order_id,),
        ).fetchone()
        if not txn:
            return {"received": True, "ignored": True, "reason": "unknown_order"}

        if event in {"payment.captured", "order.paid"} and txn["status"] != "paid":
            conn.execute(
                """
                UPDATE payment_transactions SET
                    status = 'paid',
                    gateway_payment_id = COALESCE(?, gateway_payment_id),
                    updated_at = ?
                WHERE id = ?
                """,
                (payment_id or None, now, txn["id"]),
            )
            if txn["transaction_type"] == "patient_guidance_session" and txn["reference_id"]:
                conn.execute(
                    "UPDATE patient_guidance_sessions SET payment_status = 'paid' WHERE id = ?",
                    (txn["reference_id"],),
                )
            elif txn["reference_id"]:
                conn.execute(
                    "UPDATE invoices SET status = 'paid' WHERE id = ?",
                    (txn["reference_id"],),
                )
            conn.commit()
        elif event == "payment.failed" and txn["status"] != "paid":
            conn.execute(
                "UPDATE payment_transactions SET status = 'failed', updated_at = ? WHERE id = ?",
                (now, txn["id"]),
            )
            conn.commit()
    finally:
        conn.close()

    record_audit_log("payment_webhook", "processed", ip_address=ip_address, detail=f"{event}:{order_id}")
    return {"received": True, "event": event, "order_id": order_id}
