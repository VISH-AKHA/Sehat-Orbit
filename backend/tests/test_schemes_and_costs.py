import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.main import app


def test_list_schemes_and_mp_filter():
    with TestClient(app) as client:
        all_res = client.get("/api/v1/schemes")
        assert all_res.status_code == 200
        all_data = all_res.json()
        assert all_data["total"] >= 5
        codes = {s["short_code"] for s in all_data["items"]}
        assert "AB-PMJAY" in codes
        assert "AB-AAM" in codes
        assert "MP-NIRAMAYAM" in codes

        mp_res = client.get("/api/v1/schemes", params={"state": "Madhya Pradesh"})
        assert mp_res.status_code == 200
        mp_data = mp_res.json()
        assert mp_data["total"] >= 4


def test_scheme_detail_and_404():
    with TestClient(app) as client:
        ok = client.get("/api/v1/schemes/scheme-pmjay")
        assert ok.status_code == 200
        assert ok.json()["short_code"] == "AB-PMJAY"

        missing = client.get("/api/v1/schemes/does-not-exist")
        assert missing.status_code == 404


def test_scheme_eligibility_guidance_never_guarantees():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/schemes/check-eligibility",
            json={
                "state": "Madhya Pradesh",
                "area_type": "rural",
                "age": 35,
                "annual_income_inr": 120000,
                "has_ration_or_samagra_id": True,
                "has_ayushman_card": True,
                "is_pregnant_or_maternal": True,
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["total"] >= 4
        assert "does not guarantee" in data["disclaimer"].lower()


def test_cost_procedures_and_estimate_demo():
    with TestClient(app) as client:
        meta = client.get("/api/v1/costs/procedures")
        assert meta.status_code == 200
        meta_data = meta.json()
        assert meta_data["is_demo_dataset"] is True
        assert len(meta_data["procedures"]) >= 5

        est = client.post(
            "/api/v1/costs/estimate",
            json={
                "procedure_name": "Normal Delivery",
                "city": "Varanasi",
                "has_ayushman_card": True,
                "area_type": "rural",
            },
        )
        assert est.status_code == 200
        est_data = est.json()
        assert est_data["is_demo"] is True
        assert "DEMO DATA" in est_data["disclaimer"]
        assert est_data["government_range"]["is_demo"] is True
        assert est_data["private_range"]["is_demo"] is True
        assert len(est_data["breakdown"]) == 3
        assert est_data["estimated_ayushman_savings_inr"] is not None
        assert len(est_data["related_facilities"]) >= 1


def test_cost_estimate_unknown_procedure_404():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/costs/estimate",
            json={"procedure_name": "Nonexistent Procedure XYZ"},
        )
        assert res.status_code == 404
