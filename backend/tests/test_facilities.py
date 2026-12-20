import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.main import app


def test_rural_user_prioritizes_primary_and_govt_facilities():
    with TestClient(app) as client:
        res = client.get(
            "/api/v1/facilities",
            params={
                "area_type": "rural",
                "district": "Varanasi",
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["is_demo_dataset"] is True
        assert data["total"] >= 5
        first_three_types = [item["facility_type"] for item in data["items"][:3]]
        assert all(
            t in {"ayushman_arogya_mandir", "phc", "chc"} for t in first_three_types
        )
        assert all(item["is_demo"] is True for item in data["items"])


def test_urban_user_discovers_across_city():
    with TestClient(app) as client:
        res = client.get(
            "/api/v1/facilities",
            params={
                "area_type": "urban",
                "district": "Lucknow",
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["total"] >= 5
        types_found = {item["facility_type"] for item in data["items"]}
        assert "doctor" in types_found
        assert "hospital" in types_found
        assert "diagnostic_centre" in types_found


def test_filters_and_distance_calculation():
    with TestClient(app) as client:
        res = client.get(
            "/api/v1/facilities",
            params={
                "area_type": "rural",
                "lat": 25.4472,
                "lng": 83.0054,
                "max_distance_km": 30,
                "max_fee_inr": 0,
                "ayushman_only": True,
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["total"] >= 1
        for item in data["items"]:
            assert item["consultation_fee_inr"] == 0
            assert item["ayushman_empanelled"] is True
            assert item["distance_km"] is not None
            assert item["distance_km"] <= 30


def test_facility_detail_and_404():
    with TestClient(app) as client:
        ok = client.get("/api/v1/facilities/fac-phc-pindra")
        assert ok.status_code == 200
        assert ok.json()["facility_type"] == "phc"

        missing = client.get("/api/v1/facilities/nonexistent-id")
        assert missing.status_code == 404
