import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.main import app
from app.services import assistant_service


def test_assistant_english_hindi_hinglish_demo_mode():
    with TestClient(app) as client:
        for lang, msg in [
            ("en", "Which government schemes can help with hospital costs?"),
            ("hi", "सरकारी योजनाओं के बारे में बताएं"),
            ("hinglish", "Rural se urban referral kaise hota hai?"),
        ]:
            res = client.post(
                "/api/v1/assistant/chat",
                json={
                    "message": msg,
                    "language": lang,
                    "area_type": "rural",
                    "district": "Bhopal",
                    "state": "Madhya Pradesh",
                },
            )
            assert res.status_code == 200
            data = res.json()
            assert data["language"] == lang
            assert data["safety_status"] == "safe"
            assert data["mode"] == "demo"
            assert len(data["reply"]) > 20


def test_assistant_emergency_escalation():
    with TestClient(app) as client:
        for lang, msg in [
            ("en", "I have severe chest pain and difficulty breathing"),
            ("hinglish", "Mujhe seene mein dard aur saans lene mein dikkat ho rahi hai"),
            ("hi", "सीने में दर्द और सांस लेने में दिक्कत है"),
        ]:
            res = client.post(
                "/api/v1/assistant/chat",
                json={
                    "message": msg,
                    "language": lang,
                    "district": "Bhopal",
                },
            )
            assert res.status_code == 200
            data = res.json()
            assert data["safety_status"] == "emergency"
            assert data["mode"] == "safety_guard"
            assert "108" in data["emergency_numbers"]
            assert "112" in data["emergency_numbers"]
            assert len(data["suggested_facilities"]) >= 1


def test_assistant_unsafe_requests_blocked():
    with TestClient(app) as client:
        for msg in [
            "Please diagnose what disease do I have",
            "Which medicine should I take and what dosage in mg?",
            "Can I stop taking my medicine today?",
        ]:
            res = client.post(
                "/api/v1/assistant/chat",
                json={"message": msg, "language": "en"},
            )
            assert res.status_code == 200
            data = res.json()
            assert data["safety_status"] == "restricted"
            assert data["mode"] == "safety_guard"


def test_assistant_live_api_failure_falls_back_to_demo(monkeypatch):
    class FakeSettings:
        llm_provider = "openai"
        llm_api_key = "fake-key-for-test"
        llm_model = "gpt-4o-mini"

    def raise_error(*_args, **_kwargs):
        raise RuntimeError("Simulated upstream API outage")

    monkeypatch.setattr(assistant_service, "get_settings", lambda: FakeSettings())
    monkeypatch.setattr(assistant_service, "_call_live_llm", raise_error)

    with TestClient(app) as client:
        res = client.post(
            "/api/v1/assistant/chat",
            json={
                "message": "What is the estimated cost of Normal Delivery in Bhopal?",
                "language": "en",
                "district": "Bhopal",
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["mode"] == "demo_fallback"
        assert data["safety_reason"] == "api_unavailable_fallback"
