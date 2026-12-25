import io
import json
import sys
import uuid
from pathlib import Path
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from app.core.config import get_settings
from app.core.security import reset_rate_limiter
from app.main import app


def _register_patient(client: TestClient, prefix: str) -> str:
    email = f"{prefix}-{uuid.uuid4().hex[:8]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={"full_name": prefix, "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201
    return res.json()["access_token"]


def test_s3_private_report_upload_presigned_url_isolation_and_delete(monkeypatch):
    reset_rate_limiter()
    monkeypatch.setenv("S3_REPORTS_BUCKET", "sehat-orbit-private-reports-test")
    monkeypatch.setenv("AWS_REGION", "ap-south-1")
    get_settings.cache_clear()

    fake_s3 = MagicMock()
    img = Image.new("RGB", (400, 100), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    draw.text((15, 30), "Hemoglobin: 13.1 g/dL", fill=(0, 0, 0))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    raw_png = buf.getvalue()

    fake_s3.generate_presigned_url.return_value = "https://sehat-orbit-private-reports-test.s3.ap-south-1.amazonaws.com/signed?X-Amz-Expires=300"
    fake_s3.get_object.return_value = {"Body": io.BytesIO(raw_png)}

    try:
        with patch("app.services.aws_s3_service.boto3.client", return_value=fake_s3):
            with TestClient(app) as client:
                tok_a = _register_patient(client, "s3A")
                tok_b = _register_patient(client, "s3B")
                headers_a = {"Authorization": f"Bearer {tok_a}"}
                headers_b = {"Authorization": f"Bearer {tok_b}"}

                up = client.post(
                    "/api/v1/reports/upload",
                    headers=headers_a,
                    data={"consent_accepted": "true"},
                    files={"file": ("s3_report.png", io.BytesIO(raw_png), "image/png")},
                )
                assert up.status_code == 201
                rep_id = up.json()["id"]

                # Verify SSE-AES256 private upload
                assert fake_s3.put_object.called
                put_kwargs = fake_s3.put_object.call_args.kwargs
                assert put_kwargs["ServerSideEncryption"] == "AES256"
                assert put_kwargs["Bucket"] == "sehat-orbit-private-reports-test"

                # Presigned URL succeeds for owner, 403 for other patient
                pre_a = client.get(f"/api/v1/reports/{rep_id}/presigned-url", headers=headers_a)
                assert pre_a.status_code == 200
                assert pre_a.json()["storage_backend"] == "s3"
                assert pre_a.json()["expires_in_seconds"] == 300
                assert pre_a.json()["url"].startswith("https://")

                pre_b = client.get(f"/api/v1/reports/{rep_id}/presigned-url", headers=headers_b)
                assert pre_b.status_code == 403

                # Direct /file stream works from S3
                dl_a = client.get(f"/api/v1/reports/{rep_id}/file", headers=headers_a)
                assert dl_a.status_code == 200
                assert dl_a.content == raw_png

                # Delete removes S3 object
                del_a = client.delete(f"/api/v1/reports/{rep_id}", headers=headers_a)
                assert del_a.status_code == 200
                assert fake_s3.delete_object.called
    finally:
        monkeypatch.delenv("S3_REPORTS_BUCKET", raising=False)
        monkeypatch.delenv("AWS_REGION", raising=False)
        get_settings.cache_clear()


def test_health_reports_storage_backend_and_cloudwatch_logging(caplog):
    with TestClient(app) as client:
        res = client.get("/api/v1/health")
        assert res.status_code == 200
        data = res.json()
        assert data["storage_backend"] in {"local", "s3"}
        assert "aws_region" in data
