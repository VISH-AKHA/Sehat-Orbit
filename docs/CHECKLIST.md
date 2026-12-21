# SEHAT ORBIT — Development Checklist

## Phase 1: Foundation (Current)
- [x] Inspect workspace and verify local Node.js & Python runtimes
- [x] Document system architecture, ER plan, API plan, and milestones (`docs/ARCHITECTURE.md`)
- [x] Initialize `.gitignore` and `.env.example`
- [x] Set up `database/schema.sql` foundation
- [x] Scaffold `backend/` FastAPI application with `/health` and config
- [x] Scaffold `frontend/` Next.js + TypeScript + Tailwind CSS shell
- [x] Verify backend `/health` and frontend build/dev locally

## Phase 2: Database, Auth & Onboarding
- [x] Implement backend PBKDF2 password hashing, signed `HttpOnly` sessions, rate limiting, and audit logs (`backend/app/core/security.py`, `backend/app/api/auth.py`)
- [x] Implement protected `GET/PUT /api/v1/profile` with ownership & role-based access control (`backend/app/api/profile.py`)
- [x] Connect frontend `AppContext`, `/auth`, `/onboarding`, `/profile`, and `/planner` to backend sessions
- [ ] Optional: Create Supabase project and configure `.env` / `.env.local` for cloud PostgreSQL + email recovery

## Phase 3: Facility Discovery, Maps & Comparison
- [x] Implement `GET /facilities`, `GET /facilities/{id}`, and `GET /facilities/meta/filters` with Haversine distance, Rural/Urban personalization & filters
- [x] Seed local SQLite database (`backend/app/db/seed_facilities.py`) with clearly marked demo facilities (hospitals, clinics, PHCs, CHCs, AAMs, diagnostics, doctors)
- [x] Build Leaflet + OpenStreetMap interactive discovery page (`/discover`) and facility detail page (`/discover/[id]`)
- [x] Build `POST /facilities/compare` & side-by-side comparison UI on `/discover`

## Phase 4: Cost Estimator & Government Schemes
- [x] Create `procedure_costs` and `government_schemes` tables in SQLite (`backend/app/db/database.py`) & `database/schema.sql`
- [x] Seed verified Central & Madhya Pradesh schemes (`AB-PMJAY`, `AB-AAM`, `MP-NIRAMAYAM`, `NHM-JSY`, `NHM-JSSK`) and clearly labelled `DEMO DATA` procedure costs
- [x] Implement `GET /costs/procedures` and `POST /costs/estimate` (rule-based comparison + connected facilities) & Recharts `/estimator` UI
- [x] Implement `GET /schemes`, `GET /schemes/{id}`, and `POST /schemes/check-eligibility` & bilingual `/schemes` UI

## Phase 5: Bilingual AI Assistant, Voice & Emergency
- [x] Implement healthcare AI safety guardrails (`backend/app/core/safety.py`)
- [x] Implement `POST /assistant/chat` (EN / HI / Hinglish) with backend-only LLM config & Demo Mode fallback
- [x] Add Web Speech API voice input & text-to-speech playback (`/assistant`) with permission & compatibility handling
- [ ] Build dedicated Emergency Guidance & nearest emergency facility finder page

## Phase 6: Referral Pathways, Care Planner & Dashboards
- [x] Implement Rural-to-Urban referral pathways (`GET /referrals/pathways`, `POST /referrals/suggest`) & UI in `/discover`
- [x] Implement Personal Care Planner & Reminders (`GET /planner`, appointments CRUD, reminders create/update) & `/planner` UI
- [x] Sync Patient Dashboard (`/dashboard`) with authenticated planner counts
- [x] Build Admin Dashboard (`/admin`) with RBAC, facility CRUD, self-verification block, data quality metrics, roles & audit logs

## Phase 7: Testing & Hackathon Demo Prep
- [x] Add pytest tests for API, AI safety guardrails, OCR/report review, verified Bhopal facilities, and Razorpay-compatible payment verification
- [x] Verify full backend pytest suite and Next.js production build
- [ ] Manual interactive browser click-through (requires Chrome DevTools / live browser session)

## Phase 8: Quality Enhancement Additions (Bilingual, OCR, Verified Bhopal Data, Payments)
- [x] Complete bilingual Hindi/English translations across Discover, Estimator, Planner, Reports, Guidance, Admin & Institution pages (preserving Hinglish in AI Assistant)
- [x] Add verified official Bhopal facilities (`source_url`, `last_verified_date`) alongside clearly labelled `DEMO DATA`
- [x] Expand AI Assistant structured FAQ (child health, nutrition, preventive care, `source_reference`, multi-turn history fallback)
- [x] Integrate `rapidocr-onnxruntime` OCR for images/scanned PDFs + `GET /reports/{id}/file` + `PUT /reports/{id}/review`
- [x] Implement `POST /payments/create-order`, `POST /payments/verify` (HMAC-SHA256), and `POST /payments/{order_id}/cancel` with `sandbox_test` vs `live_razorpay` mode
