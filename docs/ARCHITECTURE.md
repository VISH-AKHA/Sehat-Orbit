# SEHAT ORBIT — Architecture & Technical Plan

**Tagline:** *Better Healthcare. Smarter Decisions. For Everyone.*

---

## 1. System Architecture

Sehat Orbit is structured as a pragmatic, hackathon-ready **two-service monorepo** (`frontend/` + `backend/`) backed by **Supabase (PostgreSQL + Auth)** and local-first fallbacks so it runs reliably on a student laptop during live demos.

```
+-------------------------------------------------------------------+
|                        USER (Rural / Urban)                       |
|   Web Browser (Desktop / Mobile) + Web Speech API (Voice/TTS)     |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST JSON
                                  v
+-------------------------------------------------------------------+
|              FRONTEND: Next.js (App Router, TS, Tailwind)         |
|  - Bilingual UI (EN / HI / Hinglish) + Voice Input/TTS            |
|  - Leaflet + OpenStreetMap Discovery & Referral Map               |
|  - Recharts Cost & Analytics Visualizations                       |
|  - Patient, Caregiver & Admin Dashboards                          |
|  - Supabase Auth Client (JWT session)                             |
+---------------------------------+---------------------------------+
                                  | REST API + Bearer JWT
                                  v
+-------------------------------------------------------------------+
|              BACKEND: Python FastAPI (Uvicorn)                    |
|  - Auth & Role Middleware (Supabase JWT verification)             |
|  - AI Healthcare Assistant (LLM + Medical Safety Guardrails)      |
|  - Cost Estimator & Referral Engine (Python + scikit-learn)       |
|  - Facility Discovery & Geo-Distance Service (Haversine)          |
|  - Government Scheme Eligibility Matcher                          |
|  - Care Planner & Reminder Service                                |
+---------------------------------+---------------------------------+
                                  | SQL / PostgREST / psycopg
                                  v
+-------------------------------------------------------------------+
|              DATABASE & AUTH: Supabase (PostgreSQL)               |
|  - Users & Profiles (Rural/Urban onboarding metadata)             |
|  - Facilities (Hospital, Clinic, PHC, AAM, Diagnostic)            |
|  - Treatment Cost Benchmarks & ML Training Data                   |
|  - Government Schemes (PM-JAY, state schemes, eligibility rules)  |
|  - Referrals, Care Plans, Reminders, AI Chat Logs                 |
+-------------------------------------------------------------------+
```

### Practical Hackathon Decisions
- **Local-first demo resilience:** If Supabase credentials or an external LLM API key are not yet configured during offline/demo testing, the backend supports a **local SQLite/mock-seed mode** or **deterministic safety-guarded fallback** for core endpoints, while seamlessly upgrading to full Supabase PostgreSQL + LLM API when `.env` keys are provided.
- **Voice & Bilingual Support:** Use the browser's native **Web Speech API** (`SpeechRecognition` for Hindi/English voice input and `speechSynthesis` for TTS) with zero extra paid API keys, plus an optional server-side fallback.
- **Maps:** **OpenStreetMap + Leaflet** (`react-leaflet`) — completely free, no API key or billing card required.
- **ML Cost Estimation:** **scikit-learn** (`RandomForestRegressor` / `Ridge` trained on synthetic + curated Indian healthcare cost benchmarks by city tier, facility type, and procedure) saved as a `.joblib` artifact for instant inference.

---

## 2. Folder Structure

```text
Sehat Orbit/
├── .env.example                 # Template for all required environment variables
├── .gitignore                   # Git ignore rules for Node, Python, envs, artifacts
├── docs/
│   ├── ARCHITECTURE.md          # Complete system architecture, ER plan, API plan
│   └── CHECKLIST.md             # Step-by-step build & verification checklist
├── database/
│   ├── schema.sql               # PostgreSQL / Supabase schema & RLS policies
│   └── seed.sql                 # Realistic rural/urban facilities, schemes & costs
├── backend/
│   ├── requirements.txt         # FastAPI, Supabase, scikit-learn, LLM SDKs
│   ├── app/
│   │   ├── main.py              # FastAPI entrypoint, CORS, router registration
│   │   ├── core/
│   │   │   ├── config.py        # Pydantic settings & env validation
│   │   │   ├── security.py      # Supabase JWT verification & role checks
│   │   │   └── safety.py        # Healthcare AI guardrails & emergency detector
│   │   ├── api/
│   │   │   ├── health.py        # Health & readiness endpoints
│   │   │   ├── auth.py          # Onboarding & profile endpoints
│   │   │   ├── facilities.py    # Discovery, geo-search & comparison
│   │   │   ├── costs.py         # ML treatment cost estimation
│   │   │   ├── referrals.py     # Rural-to-urban referral pathways
│   │   │   ├── schemes.py       # Govt healthcare scheme discovery & matching
│   │   │   ├── assistant.py     # Bilingual AI healthcare assistant
│   │   │   ├── planner.py       # Personal care planner & reminders
│   │   │   └── admin.py         # Admin analytics & facility management
│   │   ├── models/              # Database/domain models
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── services/            # Business logic (geo, LLM, scheme matcher)
│   │   └── ml/                  # scikit-learn training script & model artifacts
│   └── tests/                   # Pytest API & safety guardrail tests
└── frontend/
    ├── package.json
    ├── next.config.ts
    ├── tsconfig.json
    ├── src/
    │   ├── app/                 # Next.js App Router pages
    │   │   ├── page.tsx         # Landing + Quick Discovery / Emergency CTA
    │   │   ├── onboarding/      # Rural/Urban onboarding flow
    │   │   ├── discover/        # Map + list facility discovery & comparison
    │   │   ├── assistant/       # Bilingual AI + Voice assistant
    │   │   ├── estimator/       # Treatment cost estimator + Recharts breakdown
    │   │   ├── referrals/       # Rural-to-urban referral pathway navigator
    │   │   ├── schemes/         # Govt scheme finder & eligibility checker
    │   │   ├── emergency/       # Emergency guidance & nearest ER finder
    │   │   ├── dashboard/       # Patient dashboard + Care planner/reminders
    │   │   └── admin/           # Admin dashboard (facility CRUD & analytics)
    │   ├── components/          # Reusable UI, Map, Charts, Voice, Language toggle
    │   ├── lib/                 # API client, Supabase client, i18n dictionaries
    │   └── types/               # Shared TypeScript interfaces
```

---

## 3. Database Entity Relationship (ER) Plan

Core entities in PostgreSQL / Supabase:

1. **`profiles`** (1:1 with `auth.users`)
   - `id` (UUID, PK, FK -> `auth.users.id`)
   - `full_name`, `phone`, `role` (`patient` | `caregiver` | `admin`)
   - `area_type` (`rural` | `urban`), `preferred_language` (`en` | `hi` | `hinglish`)
   - `district`, `state`, `pincode`, `lat`, `lng`
   - `income_bracket`, `has_ayushman_card` (bool), `created_at`

2. **`facilities`**
   - `id` (UUID/TEXT, PK)
   - `name`, `facility_type` (`hospital` | `clinic` | `phc` | `chc` | `ayushman_arogya_mandir` | `diagnostic_centre` | `doctor`)
   - `ownership` (`government` | `private` | `trust`)
   - `address`, `district`, `state`, `pincode`, `lat`, `lng`, `phone`
   - `specialties` (text[]), `services` (text[]), `consultation_fee_inr` (integer), `opening_hours` (text)
   - `emergency_available` (bool), `ambulance_available` (bool), `ayushman_empanelled` (bool)
   - `tier_level` (`primary` | `secondary` | `tertiary`), `rating` (numeric), `is_verified` (bool), `is_demo` (bool), `created_at`

3. **`treatment_costs`**
   - `id` (UUID, PK)
   - `procedure_name`, `category` (e.g., `cardiology`, `maternity`, `diagnostics`, `orthopedics`)
   - `facility_id` (UUID, nullable FK -> `facilities.id`)
   - `facility_type`, `ownership`, `city_tier` (`rural` | `tier2` | `metro`)
   - `min_cost_inr`, `max_cost_inr`, `avg_cost_inr`, `ayushman_covered` (bool)

4. **`government_schemes`**
   - `id` (UUID, PK)
   - `name`, `name_hi`, `short_code` (e.g., `PMJAY`, `JSY`, `CGHS`)
   - `level` (`central` | `state`), `state_name` (nullable)
   - `description`, `description_hi`, `benefits_summary`, `coverage_amount_inr`
   - `eligibility_rules` (JSONB: income max, area_type, categories)
   - `required_documents` (text[]), `official_url`

5. **`referrals`**
   - `id` (UUID, PK)
   - `patient_id` (UUID, FK -> `profiles.id`)
   - `source_facility_id` (UUID, FK -> `facilities.id`)
   - `target_facility_id` (UUID, FK -> `facilities.id`)
   - `condition_summary`, `urgency` (`routine` | `urgent` | `emergency`)
   - `estimated_travel_km`, `estimated_cost_inr`, `status` (`recommended` | `initiated` | `completed`)

6. **`care_plans` & `reminders`**
   - `care_plans`: `id`, `patient_id` (FK), `title`, `condition`, `start_date`, `end_date`, `notes`
   - `reminders`: `id`, `care_plan_id` (FK), `patient_id` (FK), `reminder_type` (`medication` | `appointment` | `test` | `followup`), `title`, `due_at`, `is_completed`, `channel` (`in_app` | `sms_sim`)

7. **`ai_conversations`**
   - `id` (UUID, PK), `user_id` (UUID, FK -> `profiles.id`), `language`, `messages` (JSONB), `safety_flagged` (bool), `created_at`

---

## 4. API Endpoint Plan

Base prefix: `/api/v1`

| Domain | Method & Path | Purpose |
|---|---|---|
| **Health** | `GET /health` | Service status, DB & ML model readiness |
| **Auth / Profile** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Local PBKDF2 + signed `HttpOnly` session auth |
| | `GET /profile`, `PUT /profile` | Protected patient profile, accessibility & consent persistence |
| **Facilities** | `GET /facilities` | Filter by lat/lng, radius, type, Ayushman, emergency |
| | `GET /facilities/{id}` | Detailed facility view |
| | `POST /facilities/compare` | Side-by-side comparison of 2–4 facilities |
| **Cost Estimator** | `GET /costs/procedures` | List supported procedures, specialties, and cities (demo dataset) |
| | `POST /costs/estimate` | Rule-based govt vs private cost range, Recharts breakdown, scheme guidance & connected facilities |
| **Referrals** | `GET /referrals/pathways`, `POST /referrals/suggest` | 5-tier rural-to-urban referral pathways & emergency bypass |
| **Care Planner** | `GET /planner`, `POST/PUT/DELETE /planner/appointments`, `POST/PUT /planner/reminders` | Protected patient appointments & care reminders |
| **Report Analyser** | `POST /reports/upload`, `GET /reports`, `GET /reports/{id}`, `POST /reports/{id}/create-reminder`, `DELETE /reports/{id}` | Private PDF/JPG/PNG report upload, EN/HI summary, reminder creation & deletion |
| **Schemes** | `GET /schemes`, `GET /schemes/{id}` | Search/filter verified Central & MP govt schemes |
| | `POST /schemes/check-eligibility` | Rule-based indicative eligibility guidance (non-guaranteed) |
| **AI Assistant** | `POST /assistant/chat` | Bilingual (EN/HI/Hinglish) chat with `safety.py` guardrails, grounded data & demo fallback |
| **Emergency** | `POST /emergency/guidance` | Immediate first-aid steps + nearest emergency facilities |
| **Care Planner** | `GET /planner/plans`, `POST /planner/plans` | Create/list care plans |
| | `GET /planner/reminders`, `POST /planner/reminders`, `PATCH /planner/reminders/{id}` | Manage & complete reminders |
| **Admin** | `GET /admin/overview`, `/admin/logs`, `/admin/users` | Real DB stats, data quality metrics, role management & audit logs |
| **Business / B2B2C** | `GET /business/plans`, `GET /business/sponsorships` | Hypothetical subscription plans & CSR/NGO sponsored quota |
| **Institution** | `POST /institution/register`, `GET /institution/portal`, `PUT /institution/facility` | Institutional registration, facility updates & aggregated analytics |
| | `POST /institution/staff`, `POST /institution/subscription/select`, `GET/PATCH /institution/enquiries` | Staff RBAC, illustrative plans & enquiries |
| | `POST /guidance/sessions`, `GET /guidance/sessions` | Optional ₹39 / sponsored ₹0 personalised guidance summaries |
| | `GET /institution/portal`, `GET /admin/business-analytics` | Institutional portal & admin B2B2C financial analytics |
| | `GET/POST/PUT/DELETE /admin/facilities`, `POST /admin/facilities/{id}/verify` | Facility management & verification (blocks self-verification) |
| | `GET/POST/PUT /admin/costs`, `GET/PUT /admin/schemes`, `POST /admin/demo/toggle` | Cost, scheme & demo dataset management |
| | `POST /reports/upload`, `GET /reports/{id}/file`, `PUT /reports/{id}/review`, `POST /reports/{id}/create-reminder`, `DELETE /reports/{id}` | Medical Report Analyser with RapidOCR + user review/confirm + private file download |
| | `POST /payments/create-order`, `POST /payments/verify`, `POST /payments/{order_id}/cancel` | Razorpay-compatible sandbox & live payment verification (HMAC-SHA256) |

---

## 5. Required Environment Variables

### Backend (`backend/.env`)
- `APP_ENV` (`development` | `production`)
- `BACKEND_PORT` (`8000`)
- `FRONTEND_ORIGIN` (`http://localhost:3000`)
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_ANON_KEY` — Supabase public anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Backend-only service role key
- `SUPABASE_JWT_SECRET` — For verifying user JWTs
- `DATABASE_URL` — PostgreSQL connection string (Supabase)
- `LLM_PROVIDER` (`gemini` | `openai` | `groq` | `mock`)
- `LLM_API_KEY` — API key for the chosen LLM provider
- `LLM_MODEL` — Model name (e.g., `gemini-2.5-flash` or `gpt-4o-mini`)

### Frontend (`frontend/.env.local`)
- `NEXT_PUBLIC_API_URL` (`http://localhost:8000/api/v1`)
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase public anon key

---

## 6. Feature Implementation Roadmap & Development Milestones

- **Milestone 1 — Foundation (Current):** Monorepo structure, architecture docs, `.env.example`, FastAPI `/health` + config, Next.js + Tailwind shell, PostgreSQL/Supabase schema & seed plan.
- **Milestone 2 — Data, Onboarding & Auth:** Supabase schema deployment + seed script, Supabase Auth integration, Rural/Urban onboarding flow, bilingual i18n context (EN/HI/Hinglish).
- **Milestone 3 — Discovery, Maps & Comparison:** OpenStreetMap + Leaflet interactive map, PHC/AAM/Hospital/Clinic/Diagnostic filters, side-by-side facility comparison.
- **Milestone 4 — ML Cost Estimator & Govt Schemes:** scikit-learn cost prediction model + Recharts breakdown, PM-JAY & state scheme eligibility matcher.
- **Milestone 5 — Bilingual AI Assistant, Voice & Emergency:** Safety-guarded LLM assistant (no diagnosis/prescription, red-flag emergency escalation), Web Speech API voice input & TTS, Emergency guidance & nearest ER.
- **Milestone 6 — Referral Pathways, Care Planner & Dashboards:** Rural-to-urban referral engine, Care Planner & Reminders, Patient Dashboard, Admin Dashboard.
- **Milestone 7 — Polish & Demo Readiness:** End-to-end testing, responsive mobile UX, demo script & seed verification.
