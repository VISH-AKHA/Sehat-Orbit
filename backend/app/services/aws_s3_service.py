from typing import Optional

import boto3
from botocore.config import Config

from app.core.config import get_settings


def is_s3_enabled() -> bool:
    return bool(get_settings().s3_reports_bucket.strip())


def _s3_client():
    settings = get_settings()
    return boto3.client(
        "s3",
        region_name=settings.aws_region.strip() or "ap-south-1",
        config=Config(signature_version="s3v4"),
    )


def build_s3_report_key(user_id: str, report_id: str, ext: str) -> str:
    prefix = get_settings().s3_reports_prefix.strip().strip("/") or "medical-reports"
    return f"{prefix}/{user_id}/{report_id}{ext}"


def upload_report_to_s3(key: str, content: bytes, mime_type: str) -> None:
    """Upload medical report privately with server-side encryption (AES256)."""
    bucket = get_settings().s3_reports_bucket.strip()
    _s3_client().put_object(
        Bucket=bucket,
        Key=key,
        Body=content,
        ContentType=mime_type,
        ServerSideEncryption="AES256",
    )


def download_report_from_s3(key: str) -> bytes:
    bucket = get_settings().s3_reports_bucket.strip()
    resp = _s3_client().get_object(Bucket=bucket, Key=key)
    return resp["Body"].read()


def generate_report_presigned_url(
    key: str,
    original_filename: str,
    mime_type: str,
    ttl_seconds: Optional[int] = None,
) -> tuple[str, int]:
    """Generate a short-lived private S3 presigned GET URL (max 900s)."""
    settings = get_settings()
    bucket = settings.s3_reports_bucket.strip()
    ttl = ttl_seconds or settings.s3_presigned_ttl_seconds
    ttl = max(60, min(int(ttl), 900))
    url = _s3_client().generate_presigned_url(
        "get_object",
        Params={
            "Bucket": bucket,
            "Key": key,
            "ResponseContentType": mime_type,
            "ResponseContentDisposition": f'inline; filename="{original_filename}"',
        },
        ExpiresIn=ttl,
    )
    return url, ttl


def delete_report_from_s3(key: str) -> None:
    bucket = get_settings().s3_reports_bucket.strip()
    _s3_client().delete_object(Bucket=bucket, Key=key)
