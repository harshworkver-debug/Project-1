# Carbon Clarity — PRD

## Problem Statement
Full-stack SaaS "Carbon Clarity" — a carbon footprint tracking and ESG compliance tool for Indian manufacturing companies. React + FastAPI + MongoDB. JWT auth. Priority: correctness of calculations + simplicity of use over visual flourish. No location branding anywhere. Users are factory managers, not sustainability experts — every screen usable by a first-timer within 3 minutes.

## Architecture
- Backend: FastAPI (`/app/backend/server.py`) — single-file routes, MongoDB via Motor, JWT bearer auth, bcrypt passwords, startup seed for 17 emission factors + admin user.
- Frontend: React 19 + Vite/CRA + shadcn/ui + Recharts + react-joyride + html2pdf.js. Dark charcoal theme (`#0F0F11` base) with muted green accent (`#4A7C59`). Fonts: Instrument Sans (headings) + IBM Plex Sans (body). Tabular numerics everywhere.
- Multi-tenancy: enforced at DB query level via `company_id` filter in `_tenant_filter`.

## User Personas
1. **Client user** — factory manager / compliance staff. Logs monthly activity from bills. Sees own company's data only.
2. **Admin** — platform operator. CRUD emission factors, view any company dashboard, resolve unlinked entries.

## Core Requirements (static)
- Login/signup via email+password (JWT)
- 17 seeded emission factors (IPCC, CEA, India GHG Program, UK DEFRA proxy)
- Automatic CO₂e calculation on entry save (kWh→MWh explicit conversion)
- Entries auto-lock 7 days after creation; corrections via `corrects_entry_id`
- Public quick-estimate calculator (no login)
- Methodology page (public)
- Client dashboard: KPI strip + monthly line + interactive scope breakdown + entries table + PDF export
- Admin panel: companies list, factor CRUD, unlinked entries
- Interactive onboarding via react-joyride (first-login tour)
- Source popover for every calculated number / emission factor

## Implemented (2026-02-09)
- ✅ Backend server + all endpoints (auth, factors, entries, preview, dashboard, admin, public)
- ✅ Emission factor seed (17 rows) — verified values match problem statement exactly
- ✅ Admin pre-seed (`admin@carbonclarity.io` / `Admin@12345`)
- ✅ Multi-tenant isolation (verified in backend tests)
- ✅ Landing page with interactive quick-estimate
- ✅ Login/Signup flows
- ✅ Client Data Entry (Scope 1/2/3 tabs, live preview, progressive disclosure)
- ✅ Client Dashboard (KPIs, line chart, clickable bar chart filters entries table, PDF download via html2pdf)
- ✅ Admin panel (companies, factor CRUD, unlinked entries)
- ✅ Methodology page (public + linked from sidebar)
- ✅ Source popovers with proxy badges
- ✅ React-joyride onboarding tour for first-time clients
- ✅ Testing agent iteration 1 — 100% backend + 100% frontend

## Backlog (P1 / P2)
- P1: Entry edit/correction UI (currently write-only from client side; audit-trail model exists in DB via `corrects_entry_id`)
- P1: Server-side idempotent admin password update on env change
- P2: FastAPI lifespan handler (migrate off deprecated `on_event`)
- P2: Aggregation pipeline for admin companies totals (N+1 → single agg)
- P2: Multi-user / role management within a company (invite teammate)
- P2: Waste & water categories once verified factors are available
- P2: Report scheduling / email
- P2: Recharts ResponsiveContainer min-height cosmetic warnings

## Test Credentials
See `/app/memory/test_credentials.md`.
