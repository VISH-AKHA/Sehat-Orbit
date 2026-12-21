import io
import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from app.core.config import get_settings
from app.core.security import reset_rate_limiter
from app.main import app
from app.services.payment_service import (
    SANDBOX_SIGNING_SECRET,
    compute_razorpay_signature,
)


def _register_patient(client: TestClient, prefix: str) -> str:
    email = f"{prefix}-{uuid.uuid4().hex[:8]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={"full_name": prefix, "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201
    return res.json()["access_token"]


def test_verified_official_bhopal_facilities_and_demo_preservation():
    with TestClient(app) as client:
        res = client.get("/api/v1/facilities", params={"district": "Bhopal", "limit": 50})
        assert res.status_code == 200
        items = res.json()["items"]
        verified_official = [f for f in items if f.get("is_verified") and not f.get("is_demo")]
        demo_items = [f for f in items if f.get("is_demo")]

        assert len(verified_official) >= 4
        assert len(demo_items) >= 1

        aiims = next((f for f in verified_official if f["id"] == "fac-real-aiims-bhopal"), None)
        assert aiims is not None
        assert aiims["source_url"] and "aiimsbhopal" in aiims["source_url"]
        assert aiims["last_verified_date"] is not None


def test_ai_assistant_expanded_faq_and_multiturn_context():
    with TestClient(app) as client:
        for topic_query in [
            "child vaccination immunization schedule",
            "iron deficiency anemia nutrition balanced diet",
            "preventive screening annual checkup hygiene",
        ]:
            res = client.post(
                "/api/v1/assistant/chat",
                json={"message": topic_query, "language": "en", "district": "Bhopal"},
            )
            assert res.status_code == 200
            data = res.json()
            assert data["safety_status"] == "safe"
            assert data["source_reference"] is not None

        # Multi-turn short follow-up using history context
        follow = client.post(
            "/api/v1/assistant/chat",
            json={
                "message": "tell me more",
                "language": "en",
                "district": "Bhopal",
                "history": [
                    {"role": "user", "content": "I have high blood pressure"},
                    {"role": "assistant", "content": "Monitor your BP regularly."},
                ],
            },
        )
        assert follow.status_code == 200
        assert follow.json()["safety_status"] == "safe"


def test_report_ocr_file_download_review_and_ownership():
    reset_rate_limiter()
    with TestClient(app) as client:
        tok_a = _register_patient(client, "ocrA")
        tok_b = _register_patient(client, "ocrB")
        headers_a = {"Authorization": f"Bearer {tok_a}"}
        headers_b = {"Authorization": f"Bearer {tok_b}"}

        # Render synthetic lab text onto PNG to test RapidOCR extraction
        img = Image.new("RGB", (520, 140), color=(255, 255, 255))
        draw = ImageDraw.Draw(img)
        draw.text((20, 30), "Hemoglobin: 12.4 g/dL", fill=(0, 0, 0))
        draw.text((20, 70), "Follow up: 15/11/2026", fill=(0, 0, 0))
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        buf.seek(0)

        upload = client.post(
            "/api/v1/reports/upload",
            headers=headers_a,
            data={"consent_accepted": "true"},
            files={"file": ("lab_scan.png", buf, "image/png")},
        )
        assert upload.status_code == 201
        rep = upload.json()
        rep_id = rep["id"]
        assert rep["extraction_status"] in {"ocr_extracted_unconfirmed", "manual_review_needed"}

        # Owner can download original file; other patient gets 403
        dl_a = client.get(f"/api/v1/reports/{rep_id}/file", headers=headers_a)
        assert dl_a.status_code == 200
        assert dl_a.headers["content-type"].startswith("image/png")

        dl_b = client.get(f"/api/v1/reports/{rep_id}/file", headers=headers_b)
        assert dl_b.status_code == 403

        # User reviews & confirms extracted values
        rev = client.put(
            f"/api/v1/reports/{rep_id}/review",
            headers=headers_a,
            json={
                "report_date": "2026-11-01",
                "extracted_tests": [{"test_name": "Hemoglobin", "value": "12.4", "unit": "g/dL"}],
                "follow_up_instructions": "Review with physician after 2 weeks",
                "follow_up_date": "2026-11-15",
            },
        )
        assert rev.status_code == 200
        rev_data = rev.json()
        assert rev_data["extraction_status"] == "user_confirmed"
        assert rev_data["extracted_tests"][0]["test_name"] == "Hemoglobin"
        assert rev_data["follow_up_date"] == "2026-11-15"


def test_payment_sandbox_order_hmac_verification_duplicate_and_cancel():
    reset_rate_limiter()
    with TestClient(app) as client:
        tok = _register_patient(client, "payuser")
        headers = {"Authorization": f"Bearer {tok}"}

        # 1. Create ₹30 guidance session
        sess = client.post(
            "/api/v1/guidance/sessions",
            headers=headers,
            json={
                "topic": "General Physician",
                "area_type": "urban",
                "district": "Bhopal",
                "state": "Madhya Pradesh",
                "request_sponsorship": False,
            },
        )
        assert sess.status_code == 201
        session_id = sess.json()["id"]
        assert sess.json()["fee_inr"] == 30

        # 2. Create sandbox payment order
        order_res = client.post(
            "/api/v1/payments/create-order",
            headers=headers,
            json={"target_type": "patient_guidance_session", "reference_id": session_id},
        )
        assert order_res.status_code == 201
        order = order_res.json()
        assert order["amount_inr"] == 30
        assert order["mode"] == "sandbox_test"
        assert order["is_simulated"] is True
        order_id = order["order_id"]

        # 3. Invalid HMAC signature -> 400
        bad_verify = client.post(
            "/api/v1/payments/verify",
            headers=headers,
            json={
                "order_id": order_id,
                "payment_id": "pay_sandbox_bad_001",
                "signature": "0000000000000000deadbeef",
            },
        )
        assert bad_verify.status_code == 400

        # 4. Valid HMAC signature -> 200 & marks session paid
        payment_id = f"pay_sandbox_{uuid.uuid4().hex[:8]}"
        valid_sig = compute_razorpay_signature(order_id, payment_id, SANDBOX_SIGNING_SECRET)
        ok_verify = client.post(
            "/api/v1/payments/verify",
            headers=headers,
            json={"order_id": order_id, "payment_id": payment_id, "signature": valid_sig},
        )
        assert ok_verify.status_code == 200
        assert ok_verify.json()["status"] == "paid"
        assert ok_verify.json()["is_simulated"] is True

        # 5. Duplicate payment on same reference_id -> 409
        dup_order = client.post(
            "/api/v1/payments/create-order",
            headers=headers,
            json={"target_type": "patient_guidance_session", "reference_id": session_id},
        )
        assert dup_order.status_code == 409

        # 6. Cancellation flow on a second guidance session
        sess2 = client.post(
            "/api/v1/guidance/sessions",
            headers=headers,
            json={
                "topic": "Cardiology",
                "area_type": "urban",
                "district": "Bhopal",
                "state": "Madhya Pradesh",
                "request_sponsorship": False,
            },
        )
        assert sess2.status_code == 201
        order2 = client.post(
            "/api/v1/payments/create-order",
            headers=headers,
            json={"target_type": "patient_guidance_session", "reference_id": sess2.json()["id"]},
        ).json()
        cancel_res = client.post(
            f"/api/v1/payments/{order2['order_id']}/cancel",
            headers=headers,
            json={"status": "cancelled"},
        )
        assert cancel_res.status_code == 200
        assert cancel_res.json()["status"] == "cancelled"

        # 7. Simulated payment must NOT inflate actual collected revenue in admin analytics
        settings = get_settings()
        adm_tok = client.post(
            "/api/v1/auth/login",
            json={
                "email": settings.admin_bootstrap_email,
                "password": settings.admin_bootstrap_password,
            },
        ).json()["access_token"]
        biz = client.get(
            "/api/v1/admin/business-analytics",
            headers={"Authorization": f"Bearer {adm_tok}"},
        )
        assert biz.status_code == 200
        assert biz.json()["actual_revenue_inr"] == 0


def test_institutional_invoice_payment_engagement_and_admin_b2b2c_analytics():
    reset_rate_limiter()
    inst_email = f"b2b-{uuid.uuid4().hex[:8]}@example.com"
    with TestClient(app) as client:
        reg = client.post(
            "/api/v1/institution/register",
            json={
                "full_name": "Dr. Rao",
                "email": inst_email,
                "password": "Password123!",
                "organisation_name": "Bhopal Diagnostic Lab Demo",
                "registration_number": "MP-LAB-2026",
                "institution_type": "diagnostic_centre",
                "contact_phone": "+91-755-222-3333",
                "facility_address": "Kolar Road, Bhopal",
                "district": "Bhopal",
                "state": "Madhya Pradesh",
            },
        )
        assert reg.status_code == 201
        r_data = reg.json()
        acct_id = r_data["institutional_account_id"]
        fac_id = r_data["facility_id"]
        inst_headers = {"Authorization": f"Bearer {r_data['access_token']}"}

        settings = get_settings()
        adm_tok = client.post(
            "/api/v1/auth/login",
            json={
                "email": settings.admin_bootstrap_email,
                "password": settings.admin_bootstrap_password,
            },
        ).json()["access_token"]
        adm_headers = {"Authorization": f"Bearer {adm_tok}"}

        assert (
            client.post(
                f"/api/v1/admin/institutions/{acct_id}/approve",
                headers=adm_headers,
                json={"decision": "approved", "notes": "Approved"},
            ).status_code
            == 200
        )

        # Select PRO_999 plan -> creates ₹999 invoice
        sel = client.post(
            "/api/v1/institution/subscription/select",
            headers=inst_headers,
            json={"plan_code": "PRO_999"},
        )
        assert sel.status_code == 200
        portal = client.get("/api/v1/institution/portal", headers=inst_headers).json()
        inv_id = portal["invoices"][0]["id"]
        assert portal["invoices"][0]["amount_inr"] == 999
        assert portal["invoices"][0]["status"] == "pending_integration"

        # Pay institutional invoice via sandbox Razorpay-compatible flow
        order = client.post(
            "/api/v1/payments/create-order",
            headers=inst_headers,
            json={"target_type": "institutional_invoice", "reference_id": inv_id},
        ).json()
        assert order["amount_inr"] == 999
        pay_id = f"pay_inst_{uuid.uuid4().hex[:8]}"
        sig = compute_razorpay_signature(order["order_id"], pay_id, SANDBOX_SIGNING_SECRET)
        ver = client.post(
            "/api/v1/payments/verify",
            headers=inst_headers,
            json={"order_id": order["order_id"], "payment_id": pay_id, "signature": sig},
        )
        assert ver.status_code == 200
        assert ver.json()["status"] == "paid"

        portal_after = client.get("/api/v1/institution/portal", headers=inst_headers).json()
        assert portal_after["invoices"][0]["status"] == "paid"

        # Facility detail view increments aggregated profile_views
        assert client.get(f"/api/v1/facilities/{fac_id}").status_code == 200
        portal_views = client.get("/api/v1/institution/portal", headers=inst_headers).json()
        assert portal_views["analytics"]["profile_views"] >= 1

        # Admin B2B2C analytics includes sponsorship quota & invoice counts cleanly
        biz = client.get("/api/v1/admin/business-analytics", headers=adm_headers)
        assert biz.status_code == 200
        b_data = biz.json()
        assert b_data["sponsored_quota_total"] >= 500
        assert b_data["paid_invoices_count"] >= 1
        assert b_data["actual_revenue_inr"] == 0
