# Sehat Orbit

**Better Healthcare. Smarter Decisions. For Everyone.**

Sehat Orbit is a **100% free** bilingual (English, Hindi, Hinglish) healthcare assistance and accessibility platform built for rural and urban patients, caregivers, healthcare institutions, and administrators.

---

## Key Features (All Free)

- **Bilingual AI Healthcare Assistant:** English, Hindi, and Hinglish guidance with strict medical safety guardrails (no diagnosis, no prescriptions, emergency escalation to `108`/`112`), grounded FAQ knowledge base (`mock` demo mode at ₹0), and optional external LLM key configuration (`gemini`, `openai`, `groq`).
- **Healthcare Facility Discovery & OpenStreetMap:** Rural-first primary care prioritization, urban city-wide discovery, Bhopal & nearby MP district coverage (verified official hospitals + clearly labelled `DEMO DATA`), Leaflet maps, and Nominatim geocoding.
- **Facility Comparison & Healthcare Cost Estimator:** Side-by-side comparison and indicative government vs. private procedure cost ranges.
- **Government Healthcare Schemes:** Central and Madhya Pradesh schemes (AB-PMJAY, Ayushman Arogya Mandir, MP Niramayam, JSY, JSSK) with document checklists and eligibility guidance.
- **Rural-to-Urban Referral Navigator:** Guided care escalation pathway (`Village → AAM/PHC → CHC → District Hospital → Tertiary`).
- **Medical Report Analyser (RapidOCR + Local / Optional S3):** Upload PDF, JPG, or PNG reports with explicit consent, local `RapidOCR` + `pypdf` extraction, user review/confirmation, follow-up reminders, local storage by default (or optional private **Amazon S3** with short-lived presigned URLs), and full deletion control.
- **Personal Care Planner & Reminders:** Private appointments, diagnostic/follow-up reminders, and optional SMTP email notifications.
- **Institutional & Admin Portals:** Free institutional registration, admin approval, facility verification workflow (no self-verification), staff RBAC, appointment enquiries, aggregated privacy-protected analytics, and audit logs.

---

## Tech Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS, Leaflet, Recharts (includes configuration-only `amplify.yml`)
- **Backend:** Python FastAPI, SQLite (`22` tables), RapidOCR (`rapidocr-onnxruntime`), `boto3` (for optional S3 storage), structured `stdout` JSON logging
- **Authentication:** Local PBKDF2-SHA256 + signed `HttpOnly` session cookies (`backend/app/core/security.py`)

---

## Local Development (₹0)

### Backend (FastAPI)
```powershell
backend\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```
- Health check: `http://127.0.0.1:8000/api/v1/health`
- Swagger docs: `http://127.0.0.1:8000/docs`

### Frontend (Next.js)
```powershell
npm --prefix frontend run dev
```
- App URL: `http://localhost:3000`

### Tests & Production Build
```powershell
backend\.venv\Scripts\pytest.exe backend\tests -v
npm --prefix frontend run build
```

See [docs/AWS_INTEGRATION.md](docs/AWS_INTEGRATION.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for architecture, environment variables, and optional AWS cost details.
