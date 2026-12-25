import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.core.config import get_settings
from app.core.security import reset_rate_limiter
from app.main import app


def test_institution_registration_approval_staff_facility_and_privacy():
    reset_rate_limiter()
    inst_email = f"inst-{uuid.uuid4().hex[:8]}@example.com"
    viewer_email = f"viewer-{uuid.uuid4().hex[:8]}@example.com"

    with TestClient(app) as client:
        # 1. Register institution
        reg = client.post(
            "/api/v1/institution/register",
            json={
                "full_name": "Dr. Mehta",
                "email": inst_email,
                "password": "Password123!",
                "organisation_name": "Bhopal Demo Heart Clinic",
                "registration_number": "MP-CE-9988",
                "institution_type": "clinic",
                "contact_phone": "+91-755-123-4567",
                "facility_address": "MP Nagar Zone I, Bhopal",
                "district": "Bhopal",
                "state": "Madhya Pradesh",
            },
        )
        assert reg.status_code == 201
        r_data = reg.json()
        assert r_data["approval_status"] == "pending"
        acct_id = r_data["institutional_account_id"]
        fac_id = r_data["facility_id"]
        owner_headers = {"Authorization": f"Bearer {r_data['access_token']}"}

        # 2. Unapproved institution cannot update facility
        blocked_upd = client.put(
            "/api/v1/institution/facility",
            headers=owner_headers,
            json={"consultation_fee_inr": 450},
        )
        assert blocked_upd.status_code == 403

        # 3. Admin approves institutional account
        settings = get_settings()
        adm = client.post(
            "/api/v1/auth/login",
            json={
                "email": settings.admin_bootstrap_email,
                "password": settings.admin_bootstrap_password,
            },
        )
        adm_headers = {"Authorization": f"Bearer {adm.json()['access_token']}"}
        appr = client.post(
            f"/api/v1/admin/institutions/{acct_id}/approve",
            headers=adm_headers,
            json={"decision": "approved", "notes": "Verified documents"},
        )
        assert appr.status_code == 200
        assert appr.json()["approval_status"] == "approved"

        # 4. Approved owner updates facility & submits for verification (cannot self-verify)
        upd = client.put(
            "/api/v1/institution/facility",
            headers=owner_headers,
            json={
                "consultation_fee_inr": 450,
                "specialties": ["Cardiology", "General Medicine"],
                "services": ["ECG", "OPD"],
                "opening_hours": "09:00 AM - 07:00 PM",
            },
        )
        assert upd.status_code == 200
        assert upd.json()["consultation_fee_inr"] == 450

        sub = client.post(
            "/api/v1/institution/facility/submit-verification",
            headers=owner_headers,
        )
        assert sub.status_code == 200
        assert sub.json()["is_verified"] is False
        assert sub.json()["verification_status"] == "pending"

        # Institution cannot call admin verify endpoint (403)
        assert (
            client.post(
                f"/api/v1/admin/facilities/{fac_id}/verify",
                headers=owner_headers,
                json={"decision": "verified"},
            ).status_code
            == 403
        )

        # 5. Owner adds viewer staff; viewer cannot edit facility or add staff
        stf = client.post(
            "/api/v1/institution/staff",
            headers=owner_headers,
            json={
                "full_name": "Viewer Staff",
                "email": viewer_email,
                "password": "Password123!",
                "staff_role": "viewer",
            },
        )
        assert stf.status_code == 201

        v_login = client.post(
            "/api/v1/auth/login",
            json={"email": viewer_email, "password": "Password123!"},
        )
        v_headers = {"Authorization": f"Bearer {v_login.json()['access_token']}"}
        assert (
            client.get("/api/v1/institution/portal", headers=v_headers).status_code
            == 200
        )
        assert (
            client.put(
                "/api/v1/institution/facility",
                headers=v_headers,
                json={"consultation_fee_inr": 100},
            ).status_code
            == 403
        )

        # 6. Free institutional tier selection + appointment enquiry
        plan_res = client.post(
            "/api/v1/institution/subscription/select",
            headers=owner_headers,
            json={"plan_code": "INSTITUTIONAL_FREE"},
        )
        assert plan_res.status_code == 200
        assert plan_res.json()["monthly_price_inr"] == 0

        enq_create = client.post(
            f"/api/v1/facilities/{fac_id}/enquiries",
            json={
                "patient_name": "Ramesh",
                "contact_phone": "9876543210",
                "preferred_date": "2026-12-26",
                "notes": "Morning callback",
            },
        )
        assert enq_create.status_code == 201
        assert "not a confirmed appointment" in enq_create.json()["notice"].lower()

        portal = client.get("/api/v1/institution/portal", headers=owner_headers).json()
        assert "invoices" not in portal
        assert "profile_views" in portal["analytics"]
        assert "patient_profiles" not in portal
