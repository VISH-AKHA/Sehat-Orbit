import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.core.security import reset_rate_limiter
from app.main import app


def _register_user(client: TestClient, prefix: str) -> str:
    email = f"{prefix}-{uuid.uuid4().hex[:8]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": f"{prefix} User",
            "email": email,
            "password": "StrongPassword123",
        },
    )
    assert res.status_code == 201
    return res.json()["access_token"]


def test_referral_pathways_and_suggestions():
    with TestClient(app) as client:
        pathways = client.get("/api/v1/referrals/pathways")
        assert pathways.status_code == 200
        p_data = pathways.json()
        assert len(p_data["stages"]) == 5
        assert "officially confirmed" in p_data["disclaimer"].lower()

        # Rural referral prioritizes primary/govt facilities
        rural_res = client.post(
            "/api/v1/referrals/suggest",
            json={
                "required_service": "Free OPD",
                "current_stage": "village",
                "area_type": "rural",
                "district": "Varanasi",
                "prefer_government": True,
            },
        )
        assert rural_res.status_code == 200
        r_data = rural_res.json()
        assert r_data["emergency_bypass"] is False
        assert r_data["recommended_facility"] is not None
        assert r_data["recommended_facility"]["ownership"] == "government"

        # Emergency bypass never delayed
        emerg_res = client.post(
            "/api/v1/referrals/suggest",
            json={
                "required_service": "Cardiology",
                "current_stage": "village",
                "area_type": "rural",
                "district": "Bhopal",
                "is_urgent": True,
            },
        )
        assert emerg_res.status_code == 200
        assert emerg_res.json()["emergency_bypass"] is True
        assert emerg_res.json()["recommended_facility"]["emergency_available"] is True


def test_referral_missing_facility_handled_cleanly():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/referrals/suggest",
            json={
                "required_service": "Proton Beam Therapy",
                "current_stage": "chc",
                "area_type": "rural",
                "district": "Bhopal",
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["recommended_facility"] is None
        assert data["missing_facility_notice"] is not None


def test_planner_appointments_reminders_ownership_and_invalid_ids():
    reset_rate_limiter()
    with TestClient(app) as client:
        # Unauthenticated blocked
        assert client.get("/api/v1/planner").status_code == 401

        token_a = _register_user(client, "plannerA")
        token_b = _register_user(client, "plannerB")
        headers_a = {"Authorization": f"Bearer {token_a}"}
        headers_b = {"Authorization": f"Bearer {token_b}"}

        # Create appointment
        created_appt = client.post(
            "/api/v1/planner/appointments",
            headers=headers_a,
            json={
                "title": "ANC Checkup",
                "facility_name": "Ayushman Arogya Mandir - Kolar Road (Demo)",
                "purpose": "Routine maternal checkup",
                "scheduled_at": "2026-12-25T10:30",
            },
        )
        assert created_appt.status_code == 201
        appt_id = created_appt.json()["id"]

        # Update appointment
        upd_appt = client.put(
            f"/api/v1/planner/appointments/{appt_id}",
            headers=headers_a,
            json={"status": "completed"},
        )
        assert upd_appt.status_code == 200
        assert upd_appt.json()["status"] == "completed"

        # User B cannot edit or delete User A's appointment
        assert (
            client.put(
                f"/api/v1/planner/appointments/{appt_id}",
                headers=headers_b,
                json={"title": "Hijacked"},
            ).status_code
            == 403
        )
        assert (
            client.delete(
                f"/api/v1/planner/appointments/{appt_id}",
                headers=headers_b,
            ).status_code
            == 403
        )

        # Invalid IDs -> 404
        assert (
            client.put(
                "/api/v1/planner/appointments/nonexistent-id",
                headers=headers_a,
                json={"title": "Valid Title"},
            ).status_code
            == 404
        )

        # Create & complete reminder
        created_rem = client.post(
            "/api/v1/planner/reminders",
            headers=headers_a,
            json={
                "reminder_type": "diagnostic_test",
                "title": "Fasting CBC Blood Test",
                "due_at": "2026-12-24T08:00",
                "notes": "Morning sample",
            },
        )
        assert created_rem.status_code == 201
        rem_id = created_rem.json()["id"]

        upd_rem = client.put(
            f"/api/v1/planner/reminders/{rem_id}",
            headers=headers_a,
            json={"is_completed": True},
        )
        assert upd_rem.status_code == 200
        assert upd_rem.json()["is_completed"] is True

        # User B cannot modify User A's reminder
        assert (
            client.put(
                f"/api/v1/planner/reminders/{rem_id}",
                headers=headers_b,
                json={"is_completed": False},
            ).status_code
            == 403
        )

        # Delete appointment
        assert (
            client.delete(
                f"/api/v1/planner/appointments/{appt_id}",
                headers=headers_a,
            ).status_code
            == 200
        )
