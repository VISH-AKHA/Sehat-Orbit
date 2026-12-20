import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.core.config import get_settings
from app.core.security import reset_rate_limiter
from app.main import app


def _login_admin(client: TestClient) -> str:
    settings = get_settings()
    res = client.post(
        "/api/v1/auth/login",
        json={
            "email": settings.admin_bootstrap_email,
            "password": settings.admin_bootstrap_password,
        },
    )
    assert res.status_code == 200
    assert res.json()["user"]["role"] == "admin"
    return res.json()["access_token"]


def test_admin_permissions_and_patient_privacy_isolation():
    reset_rate_limiter()
    with TestClient(app) as client:
        # Unauthenticated -> 401
        assert client.get("/api/v1/admin/overview").status_code == 401

        # Patient role -> 403 on admin endpoints
        email = f"pat-{uuid.uuid4().hex[:8]}@example.com"
        pat = client.post(
            "/api/v1/auth/register",
            json={"full_name": "Pat", "email": email, "password": "Password123!"},
        ).json()
        pat_headers = {"Authorization": f"Bearer {pat['access_token']}"}
        assert (
            client.get("/api/v1/admin/overview", headers=pat_headers).status_code == 403
        )

        # Admin role -> 200 on admin endpoints, but 403 on patient private profile
        admin_token = _login_admin(client)
        admin_headers = {"Authorization": f"Bearer {admin_token}"}
        ov = client.get("/api/v1/admin/overview", headers=admin_headers)
        assert ov.status_code == 200
        assert ov.json()["stats"]["total_facilities"] >= 20
        assert "data_quality" in ov.json()

        # Admin cannot access patient private health profile
        assert client.get("/api/v1/profile", headers=admin_headers).status_code == 403


def test_admin_facility_crud_self_verify_block_and_audit_logs():
    reset_rate_limiter()
    with TestClient(app) as client:
        admin_token = _login_admin(client)
        headers = {"Authorization": f"Bearer {admin_token}"}

        # Create facility
        created = client.post(
            "/api/v1/admin/facilities",
            headers=headers,
            json={
                "name": "Test Bhopal Clinic (Demo)",
                "facility_type": "clinic",
                "ownership": "private",
                "address": "MP Nagar Zone II",
                "district": "Bhopal",
                "state": "Madhya Pradesh",
                "lat": 23.233,
                "lng": 77.434,
                "services": ["General OPD"],
                "is_demo": True,
            },
        )
        assert created.status_code == 201
        fac_id = created.json()["id"]
        assert created.json()["is_verified"] is False

        # Self-verification by same submitter/admin must be blocked (403)
        self_verify = client.post(
            f"/api/v1/admin/facilities/{fac_id}/verify",
            headers=headers,
            json={"decision": "verified", "notes": "Attempting self verify"},
        )
        assert self_verify.status_code == 403

        # Verify an existing seeded facility (submitted_by_user_id is None)
        verify_ok = client.post(
            "/api/v1/admin/facilities/fac-clinic-ayodhya-bpl/verify",
            headers=headers,
            json={"decision": "verified", "notes": "Checked demo listing"},
        )
        assert verify_ok.status_code == 200
        assert verify_ok.json()["is_verified"] is True

        # Reset it back to demo/pending so seeded state stays clean
        client.post(
            "/api/v1/admin/facilities/fac-clinic-ayodhya-bpl/verify",
            headers=headers,
            json={"decision": "rejected", "notes": "Reset demo state"},
        )

        # Update & delete created facility
        upd = client.put(
            f"/api/v1/admin/facilities/{fac_id}",
            headers=headers,
            json={"phone": "+91-755-000-9999"},
        )
        assert upd.status_code == 200
        assert upd.json()["phone"] == "+91-755-000-9999"

        deleted = client.delete(f"/api/v1/admin/facilities/{fac_id}", headers=headers)
        assert deleted.status_code == 200

        # Audit logs recorded
        logs = client.get("/api/v1/admin/logs", headers=headers)
        assert logs.status_code == 200
        actions = {item["action"] for item in logs.json()["items"]}
        assert "admin_facility_create" in actions
        assert "admin_facility_delete" in actions
