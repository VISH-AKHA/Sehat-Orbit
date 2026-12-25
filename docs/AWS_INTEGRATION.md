# Sehat Orbit — Zero-Cost & Optional AWS Integration Guide

> **Mission:** Sehat Orbit is a **100% free** healthcare assistance and accessibility platform. All payment gateways and paid subscriptions have been removed, and all core features run locally at **₹0** without requiring any paid cloud service.

---

## 1. Status of Integrations (Implemented vs. Configuration-Only)

| Component | Status | Default Local Mode (₹0) | Optional Cloud Mode & Cost Notes |
|---|---|---|---|
| **Database (`SQLite`)** | **Implemented** | `backend/sehat_orbit.db` (`22` tables, ₹0) | No RDS, EFS, or DynamoDB used. |
| **Medical Report Storage (`Local` + Optional `Amazon S3`)** | **Implemented** | `backend/uploads/reports/` (₹0 when `S3_REPORTS_BUCKET` is blank) | Optional private S3 bucket (`SSE-AES256`, `300s` presigned URLs). AWS S3 Free Tier covers up to 5 GB, 20,000 GETs, and 2,000 PUTs/month for 12 months on new AWS accounts; beyond that or after 12 months, standard S3 storage, request, and data-transfer charges apply. |
| **CloudWatch-Compatible JSON Logging** | **Implemented** | Structured JSON logs to `stdout` (₹0, no AWS API calls) | Emits `method`, `path`, `status_code`, `duration_ms`, `error_type` (never logs passwords, tokens, or PHI). If ingested into CloudWatch Logs on AWS, the always-free tier covers 5 GB/month ingestion + 5 GB archiving; exceeding 5 GB incurs per-GB charges. |
| **Frontend Build Config (`AWS Amplify`)** | **Configuration-Only** (`amplify.yml`) | `npm --prefix frontend run dev` (`http://localhost:3000`, ₹0) | Amplify Hosting has a free tier (1,000 build mins/mo, 15 GB/mo served); exceeding those limits incurs usage charges. |
| **Backend Container (`backend/Dockerfile`)** | **Configuration-Only** | `uvicorn app.main:app` (`http://127.0.0.1:8000`, ₹0) | Generic container definition for local Docker or any persistent-disk host. |
| **Authentication** | **Implemented (Local PBKDF2 + `HttpOnly` Cookies)** | `backend/app/core/security.py` (₹0) | **Amazon Cognito is NOT integrated.** |
| **AI Healthcare Assistant** | **Implemented (FAQ Demo + Optional Gemini/OpenAI/Groq)** | `LLM_PROVIDER=mock` (₹0 safe FAQ fallback) | **Amazon Bedrock is NOT integrated.** |

---

## 2. Optional Amazon S3 Security & Usage Details

- **Implementation:** [aws_s3_service.py](file:///c:/Users/vxsha/OneDrive/Desktop/Sehat%20Orbit/backend/app/services/aws_s3_service.py), [report_service.py](file:///c:/Users/vxsha/OneDrive/Desktop/Sehat%20Orbit/backend/app/services/report_service.py), [reports.py](file:///c:/Users/vxsha/OneDrive/Desktop/Sehat%20Orbit/backend/app/api/reports.py).
- **Local Fallback (Default):** Leave `S3_REPORTS_BUCKET=` blank in `.env`. Reports are stored locally in `backend/uploads/reports/` with RapidOCR extraction (`rapidocr-onnxruntime` + `pypdf`) and served via owner-only `GET /api/v1/reports/{id}/file`.
- **When `S3_REPORTS_BUCKET` Is Set:**
  - Use a private S3 bucket with **Block all public access = ON** (never public ACLs).
  - Objects are uploaded with `ServerSideEncryption="AES256"` (SSE-S3, no KMS key fee) under `medical-reports/{user_id}/{report_id}.{ext}`.
  - `GET /api/v1/reports/{id}/presigned-url` verifies `row["user_id"] == current_user["id"]` (`403` otherwise) and returns a `300s` (max `900s`) SigV4 presigned URL.
  - `DELETE /api/v1/reports/{id}` removes both the S3 object and the SQLite metadata row.

---

## 3. CloudWatch-Compatible Structured JSON Logging

- **Implementation:** [logging_config.py](file:///c:/Users/vxsha/OneDrive/Desktop/Sehat%20Orbit/backend/app/core/logging_config.py) and `cloudwatch_request_logging_middleware` in [main.py](file:///c:/Users/vxsha/OneDrive/Desktop/Sehat%20Orbit/backend/app/main.py).
- Writes single-line JSON to `stdout` without calling paid CloudWatch APIs directly.
- Never logs request bodies, passwords, session cookies, or medical report contents.
