import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.main import app


def test_bhopal_facilities_and_areas():
    with TestClient(app) as client:
        res = client.get(
            "/api/v1/facilities",
            params={"area_type": "urban", "district": "Bhopal"},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["total"] >= 7
        addresses = " ".join(item["address"] for item in data["items"])
        for area in [
            "Kolar Road",
            "MP Nagar",
            "Hoshangabad Road",
            "Bairagarh",
            "Ayodhya Bypass",
            "Govindpura",
        ]:
            assert area in addresses

        for item in data["items"]:
            assert item["state"] == "Madhya Pradesh"
            assert 22.9 <= item["lat"] <= 23.5
            assert 77.1 <= item["lng"] <= 77.7
            if item["is_demo"]:
                assert item["is_verified"] is False
            else:
                assert item["is_verified"] is True
                assert item.get("source_url")


def test_nearby_mp_districts():
    with TestClient(app) as client:
        for dist in ["Sehore", "Raisen", "Vidisha", "Narmadapuram"]:
            res = client.get(
                "/api/v1/facilities",
                params={"area_type": "rural", "district": dist},
            )
            assert res.status_code == 200
            data = res.json()
            assert data["total"] >= 1
            item = data["items"][0]
            assert item["district"] == dist
            assert item["state"] == "Madhya Pradesh"
            assert 22.5 <= item["lat"] <= 24.0
            assert 76.8 <= item["lng"] <= 78.2
            if item["is_demo"]:
                assert item["is_verified"] is False
            else:
                assert item["is_verified"] is True
                assert item.get("source_url")


def test_bhopal_cost_estimates_all_seven_procedures():
    procedures = [
        "Normal Delivery",
        "C-Section Delivery",
        "Cataract Surgery",
        "Appendectomy",
        "Angioplasty (Single Stent)",
        "MRI Brain",
        "Complete Blood Count (CBC)",
    ]
    with TestClient(app) as client:
        for proc in procedures:
            res = client.post(
                "/api/v1/costs/estimate",
                json={
                    "procedure_name": proc,
                    "city": "Bhopal",
                    "state": "Madhya Pradesh",
                    "area_type": "urban",
                },
            )
            assert res.status_code == 200
            data = res.json()
            assert data["selected_city"] == "Bhopal"
            assert data["selected_state"] == "Madhya Pradesh"
            assert data["government_range"] is not None
            assert data["private_range"] is not None
            assert data["is_demo"] is True
            assert len(data["related_facilities"]) >= 1


def test_no_unrelated_city_fallback():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/costs/estimate",
            json={
                "procedure_name": "Normal Delivery",
                "city": "Indore",
                "state": "Madhya Pradesh",
            },
        )
        assert res.status_code == 404


def test_existing_cities_preserved():
    with TestClient(app) as client:
        for dist in ["Varanasi", "Lucknow", "Delhi"]:
            res = client.get("/api/v1/facilities", params={"district": dist})
            assert res.status_code == 200
            assert res.json()["total"] >= 3
