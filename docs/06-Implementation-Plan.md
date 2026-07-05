# 06 — Implementation Plan

## CA Practice OS v2

**Archetype:** Full System (workflows + UI)  
**Stack:** React + Vite + Tailwind + Ant Design · Supabase · Pucho AI Studio · Vercel  
**Pucho build order:** Workflows → Proxy → UI → Harden (non-negotiable per creation-guideline §6)

---

## Pre-Flight: Existing v1 Audit

The current codebase (`src/`) is a working v1 with 11 pages, Zustand store, and 18 Google Sheets as data store. These must be replaced/integrated, not discarded:

| Asset | v1 State | v2 Action |
|---|---|---|
| Vite + React + Tailwind + Ant | Present, working | Keep, retheme to Pucho tokens |
| 11 pages | Present | Rebuild with header-title rule, remove hardcoded `<h1>`s |
| Zustand store (27 slices) | Present, reads Sheets CSV | Migrate to Supabase fetches |
| Google Sheets (18 GIDs) | Source of truth | Keep as Pucho workflow data layer; UI reads Supabase |
| `authContext.jsx` | Hardcoded demo (admin@pucho.ai / pucho123) | Replace with Supabase Auth |
| `api.js` | Direct webhook calls from browser | Replace with Edge Function proxy |
| `nav.js` | **Does not exist** | Create — single source for sidebar + header |
| Theme color | `#c74b63` (wrong) | Replace with Pucho `#8b5cf6` tokens |
| `format.js` | Indian currency (correct) | Keep as-is |
| `compliance.js` | Correct overdue logic | Keep as-is |
| 7 audit bugs | Present in v1 pages | Fix inline during Phase 5 |

---

## Phase 1: Setup & Standardize

**Goal:** Align the existing codebase with the Pucho Frontend design system and prepare Supabase project.

**Tasks:**
1. Create `src/config/nav.js` — `NAV` array with all 10 nav items (Dashboard, Clients, Compliance, Documents, Notices, Invoices, GST Recon, MIS Reports, Updates, Settings) + `titleForPath()`
2. Replace `tailwind.config.js` with Pucho design tokens (per pucho-frontend §2)
   - **Note (G8):** Existing codebase uses `#c74b63` (Muted Rose) from `pucho_os_ui_specification.md`. This is replaced with `#8b5cf6` (Pucho violet) per pucho-frontend skill. `pucho_os_ui_specification.md` is a master template for other Pucho OS products — CA OS overrides to violet.
3. Retheme Ant `ConfigProvider` to `puchoAntTheme` (violet primary, 14px radius, Inter font)
4. Upgrade `DashboardLayout.jsx` to pucho layout shell: sidebar reads `NAV`, header derives title from `titleForPath()`, no gap, `<main>` padding only
5. Create Supabase project, note URL + anon key
6. Standardize `.env.example` with all env vars (pucho-frontend §9 format)
7. Install missing deps: `react-hook-form`, `@hookform/resolvers`, `zod`, `@tanstack/react-table`, `sonner`, `react-error-boundary`, `framer-motion`
8. Create `src/data/mockData.js` with Indian-context seed data
9. Delete `src/data/appData.js` (234-line static fallback) — replace with mockData.js

**DONE when:** `nav.js` exists, theme tokens render correctly, Supabase project is accessible, layout shell uses header-title rule, mock data renders in Dashboard.

---

## Phase 2: Import Pucho Workflows

**Goal:** Import all 50 workflow JSON files into Pucho AI Studio, connect integrations, run smoke tests, collect 23 webhook URLs for Phase 3.

**Tasks:**
1. Import P0 (23 workflows) — by batch per IMPLEMENTATION-PLAN.md:
   - Batch 1: WF-10, WF-20, WF-25 (Compliance + Documents + Notices)
   - Batch 2: WF-21, WF-26, WF-27, WF-28, WF-47 (Escalation + Notice replies + WhatsApp)
   - Batch 3: WF-16, WF-17, WF-18, WF-30, WF-31 (GST recon + OCR + Tally)
   - Batch 4: WF-1, WF-2, WF-35, WF-36, WF-39, WF-40 (Dashboard + MIS + Regulatory)
   - Batch 5: WF-42, WF-43, WF-44, WF-50 (Settings + Billing + Health)
2. Import P1 (17 workflows) — including WF-3 (Quick Stats Refresh)
3. Import P2 (10 workflows)
4. Connect integrations: Google Sheets (OAuth2, all 18 GIDs), Gmail (OAuth2), WhatsApp (API Key), Tally Setu, Google Drive, Google Calendar, Pucho AI LLM + OCR (built-in)
5. Smoke-test: trigger each webhook workflow manually, verify sheet writes, verify scheduled workflows fire once
6. **Collect webhook URLs** — 23 total:

   **P0 webhook (14):** WF-3, 16, 17, 18, 20, 26, 27, 30, 31, 36, 40, 42, 43, 47  
   **P1 webhook (3):** WF-5, 33, 38  
   **P2 webhook (6):** WF-6, 8, 23, 24, 34, 41

7. Populate `.env.example` with all 23 `PUCHO_WFxx_URL` env vars

**DONE when:** All 50 workflows imported, all integrations connected, webhook-triggered workflows return 200 on manual test, all 23 webhook URLs collected.

---

## Phase 3: Supabase Backend

**Goal:** Stand up the 16-table schema with RLS, create the Edge Function proxy.

**Tasks:**
1. Run full DDL from Backend Schema (16 tables with PKs, FKs, defaults, triggers)
2. Apply 64 RLS policies (3 role tiers: owner, manager, staff; scoped by `client_id`)
3. Create 4 storage buckets (documents, invoices, reports, firm-assets) — private, RLS-gated
4. Create Supabase Edge Function `pucho-proxy`:
   - Accepts `{ action, payload }` from `triggerWorkflow()`
   - Validates body with Zod (action enum, payload shape per workflow)
   - Verifies Supabase session (JWT)
   - Scopes by `client_id`
   - Rate-limits 10/min/user
   - Forwards to correct Pucho webhook URL (held server-side, never returned)
   - Returns generic success/failure (no internal errors)
5. Create remaining Edge Functions:
   - `auth-login`: Supabase Auth sign-in, returns JWT + user
   - `auth-register`: sign-up with firm profile
   - `sheet-sync`: reads Google Sheets via service account → writes to Supabase tables (background, 15-min cron)
   - `export-report`: generates CSV/PDF from Supabase queries
6. Seed tables with Google Sheets data (one-time migration run)
7. Set up `sheet-sync` Edge Function cron (every 15 min) to keep Supabase in sync with Sheets

**DONE when:** All 16 tables created, RLS policies active, `pucho-proxy` Edge Function deployed and callable, sheet-sync runs successfully, `triggerWorkflow()` returns real data (not mock).

---

## Phase 4: Authentication

**Goal:** Replace hardcoded demo auth with Supabase Auth + verbatim Pucho Login page.

**Tasks:**
1. Create `src/context/AuthContext.jsx` with Supabase Auth (per pucho-frontend §6 contract):
   - `login(email, password)` → calls `auth-login` Edge Function
   - `user` state with Supabase session
   - `logout()`
2. Copy `reference/login/Login.jsx` verbatim into `src/pages/Login.jsx`
3. Copy login assets (logo.png, mascot PNGs) into `public/`
4. Create `src/components/ProtectedRoute.jsx` — redirects to `/login` if no session
5. Wire React Router: `/login` → Login, all `/app/*` → ProtectedRoute → DashboardLayout
6. Add `client_id` scoping to all Supabase queries (tenant isolation)
7. Remove old hardcoded auth (`admin@pucho.ai` / `pucho123`)

**DONE when:** Login page renders with mascots + gradient, Supabase Auth sign-in works, protected routes redirect unauthenticated users, session persists on refresh.

---

## Phase 5: Core Features (10 Modules)

**Build order follows dependency chain.** Each module: rebuild page from scratch per pucho-frontend patterns (Card, StatCard, Button, DataGrid, StatusPill, sonner toasts, skeleton loaders). Pages never render their own `<h1>` — header derives from `NAV`.

### 5.1 Dashboard

Calls: WF-1 (daily summary), WF-2 (billing status), WF-3 (manual refresh button)
- 4 KPI tiles (total clients, open notices, pending documents, firm credits)
- Notice table with AI draft status
- Recon chart (GSTR-2B vs books)
- Firm Health bar (weighted: compliance 50% + notices 25% + docs 15% + billing 10%)
- Manual "Refresh Stats" button → `triggerWorkflow('WF-3', {})`
- **BUG FIX #1**: Inverted overdue logic — overdue items show red, not green
- **BUG FIX #2**: `deltaColor()` utility — positive delta uses green only for good metrics; negative metrics (overdue count, ITC at risk) show green on decrease, red on increase
- **BUG FIX #6**: Indian number formatting applied to all ₹ values

### 5.2 Clients

Calls: WF-5 (onboarding webhook)
- Client list (DataGrid: search, sort, paginate)
- Client detail card (services, open notices, compliance status)
- Add/Edit Client form (Zod + react-hook-form)
- Empty state: "No clients yet — add your first client"

### 5.3 Compliance

Calls: WF-10 (daily reminders), WF-11 (weekly summary), WF-12 (GCal sync) — all schedule-triggered
- Compliance calendar view (monthly grid, color-coded by status)
- Overdue items list (red pill), due-soon (amber), filed (green)
- **BUG FIX #1**: Overdue detection uses correct `getDueDays()` logic
- Bulk status update
- `react-error-boundary` around calendar widget

### 5.4 Documents

Calls: WF-20 (document request + WhatsApp), WF-21 (chase escalation)
- Document list per client (status: pending/submitted/approved/rejected)
- Request document form → triggers WF-20
- Upload area (drag-and-drop, Supabase Storage, UUID rename, MIME check)
- Chase log timeline (reads `documentChaseLog`)

### 5.5 Notices

Calls: WF-26 (AI draft), WF-27 (approval + dispatch), WF-28 (status tracking)
- Notice table (from: department, section, due date, status)
- Notice detail view with AI draft panel
- "Generate Draft" button → triggers WF-26, shows spinner, displays draft
- Approval workflow: Edit → Approve → triggers WF-27 for dispatch
- **BUG FIX #3**: AI drafts fetched from WF-26, never hardcoded
- **BUG FIX #4**: Legal authority name sourced from firmSettings, not hardcoded "Jurisdictional Assessing Officer"
- Response log timeline (reads `noticeResponseLog`)

### 5.6 Invoices

Calls: WF-30 (OCR extraction), WF-31 (push to Tally)
- Invoice list with OCR status (pending/extracted/verified/pushed)
- Upload invoice → triggers WF-30, shows extracted fields for review
- Push to Tally button → triggers WF-31
- **BUG FIX #6**: All amounts use `toLocaleString('en-IN')`

### 5.7 GST Reconciliation

Calls: WF-16 (trigger recon), WF-17 (match books), WF-18 (mismatch report)
- Trigger Recon button → WF-16, shows progress (running/completed/failed)
- Recon results table: vendor, GSTR-2B amount vs books amount, match %, ITC at risk
- Mismatch drill-down (reads `gstReconDetails`)
- **BUG FIX #5**: All dashboard totals reconcile — sums from detail rows match KPI tile values exactly
- **BUG FIX #2**: ITC at risk tile uses deltaColor for reverse metric

### 5.8 MIS Reports

Calls: WF-35 (monthly report generation), WF-36 (email distribution)
- Report list (month, status, generated date)
- Report preview card (highlights, charts re-rendered from Supabase data)
- "Generate Report" → triggers WF-35
- "Email Report" → triggers WF-36 with recipient list

### 5.9 Regulatory Updates

Calls: WF-39 (change detection), WF-40 (client broadcast)
- Updates feed (date, title, summary, affected client count)
- Broadcast button → WF-40 (select clients, WhatsApp dispatch)
- Mark as read / archive

### 5.10 Settings

Calls: WF-42 (firm settings sync), WF-43 (role permissions), WF-44 (billing sync — schedule)
- Firm profile form (name, PAN, GSTIN, address, logo upload)
- User management table (name, email, role: owner/manager/staff)
- Role permission matrix
- Billing ledger view (reads `billingLedger`)
- Service subscription management
- Audit log viewer (reads `auditLog` table)
- **BUG FIX #7**: All entity mutations write to `auditLog` (timestamp, workflow_id, action, entity, old_value, new_value, user)

**DONE when:** All 10 modules render with live Supabase data, all 7 bugs are fixed, every page has empty/loading/error states, every workflow call goes through `triggerWorkflow()` proxy.

---

## Phase 6: UI Polish

**Goal:** Responsive design, state handling, Pucho branding.

**Tasks:**
1. Responsive breakpoints: stat grids `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`, tables horizontal-scroll on mobile, sidebar → hamburger on `<768px`
2. Skeleton loaders on every page (initial data fetch)
3. Empty states with illustrations + CTA for every empty table
4. Error boundaries around complex widgets (calendar, recon chart, report preview)
5. sonner toasts on all mutations (success/error)
6. "MOCK DATA" pill removed — all data now from Supabase
7. Login page: verify byte-for-byte match with canonical template
8. Branding badge: add to root `App.jsx` (bottom-right, fixed, `z-[9999]`)

**DONE when:** Every page renders correctly at 375px, 768px, 1440px; all loading/empty/error states trigger visually; Login matches canonical template; branding badge visible.

---

## Phase 7: Harden

**Goal:** Full pucho-secure-build checklist (all 11 controls for full system).

**Tasks:**
1. **Secrets audit**: No `VITE_` prefix on webhook URLs, service_role key, or AI Studio key; all in Edge Function env only
2. **Rate limiting** on all 5 Edge Functions (auth: 5/15min, data: 60/min, proxy: 10/min/user, upload: 5/min)
3. **Zod validation** server-side in every Edge Function (type, length, enum, required)
4. **RLS audit**: verify all 64 policies active, cross-tenant isolation confirmed (Client A cannot see Client B)
5. **Auth hardening**: token expiry 60min, refresh in httpOnly, account lockout after 5 failures
6. **CORS**: whitelist exact Vercel origin, no wildcard
7. **Security headers** in `vercel.json`: CSP (self + Supabase + Pucho host), X-Frame-Options DENY, nosniff, HSTS, Referrer-Policy, remove X-Powered-By
8. **Upload safety**: MIME+size check, UUID rename, private bucket, signed URLs
9. **Error leakage**: generic messages only, full errors to Sentry, request ID for support
10. **LLM/webhook trust**: validate WF-26 AI draft shape before render, escape HTML
11. **Pucho-native**: per-user call budget, usage logging, webhook signing verification

**DONE when:** All 11 pucho-secure-build controls verified, no secrets in client bundle, cross-tenant test returns 403, security headers respond correctly on deployed URL.

---

## Phase 8: Deploy

**Goal:** Production deployment on Vercel.

**Tasks:**
1. Push codebase to GitHub repo
2. Connect Vercel to repo, set build command `npm run build`, output `dist`
3. Set all server-side env vars in Vercel dashboard (Supabase URL/anon-key, Edge Function URLs)
4. Set all 23 Pucho webhook URL env vars in Supabase Edge Function environment
5. Configure custom domain (e.g., `ca-os.pucho.ai`)
6. Verify `vercel.json` headers in production response
7. Run smoke test: login → dashboard loads → trigger WF-16 → trigger WF-26 → trigger WF-20 → verify all workflows respond
8. Enable Vercel Analytics + Supabase observability

**DONE when:** Production URL loads, login works end-to-end, all 10 modules render with live data, all webhook workflows return 200, security headers confirmed.

---

## Bug Fix Cross-Reference

| Bug | Severity | Module | Phase | Fix |
|---|---|---|---|---|
| #1 Inverted overdue logic | P0 | Dashboard, Compliance | 5.1, 5.3 | Use correct `getDueDays()`; red = overdue, amber = soon, green = filed |
| #2 Green on bad metrics | P0 | Dashboard, GST Recon | 5.1, 5.7 | `deltaColor()` reverse logic — decrease in overdue/ITC-risk = green |
| #3 Hardcoded AI drafts | P0 | Notices | 5.5 | Fetch from WF-26, never hardcode |
| #4 Wrong legal authority | P1 | Notices | 5.5 | Source from `firmSettings.authority_name` |
| #5 Non-reconciling numbers | P1 | GST Recon | 5.7 | Dashboard totals sum from `gstReconDetails` detail rows |
| #6 Indian number formatting | P1 | Dashboard, Invoices | 5.1, 5.6 | `toLocaleString('en-IN')` on all ₹ values (already correct, verify) |
| #7 Missing audit trail | P1 | Settings | 5.10 | All mutations write to `auditLog` table |

---

## Phase Dependency Map

```
Phase 1 (Setup)
   │
   ▼
Phase 2 (Workflows) ──── must complete before Phase 3 (webhook URLs needed)
   │
   ▼
Phase 3 (Backend) ────── must complete before Phase 4 (Auth needs Supabase)
   │
   ▼
Phase 4 (Auth) ───────── must complete before Phase 5 (protected routes needed)
   │
   ▼
Phase 5 (Core Features) → 5.1 Dashboard → 5.2 Clients → 5.3 Compliance
                              → 5.4 Documents → 5.5 Notices → 5.6 Invoices
                              → 5.7 GST Recon → 5.8 MIS → 5.9 Regulatory → 5.10 Settings
   │
   ▼
Phase 6 (UI Polish) ──── can start after Phase 5.1 (parallel with remaining modules)
   │
   ▼
Phase 7 (Harden) ─────── must run after Phase 5 complete (needs all Edge Functions)
   │
   ▼
Phase 8 (Deploy)
```

---

## Estimated Effort

| Phase | Effort | Owner Skill |
|---|---|---|
| 1. Setup | 2-3 days | pucho-frontend |
| 2. Workflows | 5-7 days | pucho-automation-architect |
| 3. Backend | 3-4 days | pucho-secure-build |
| 4. Auth | 1-2 days | pucho-frontend + pucho-secure-build |
| 5. Core Features | 10-14 days | pucho-frontend |
| 6. UI Polish | 2-3 days | pucho-frontend |
| 7. Harden | 2-3 days | pucho-secure-build |
| 8. Deploy | 1 day | all |
| **Total** | **26-37 days** | |