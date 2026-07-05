# 03 — App Flow

## CA Practice OS v2

---

## Pages (12)

| # | Page | Route | Purpose |
|---|---|---|---|
| 1 | Login | `/login` | Auth gate, canonical Pucho login (mascots + violet gradient) |
| 2 | Dashboard | `/overview` | 4 KPI tiles, notice table, recon chart, firm health bar, manual refresh |
| 3 | Clients | `/clients` | Client list with search, filter, sort, pagination |
| 4 | Client Profile | `/clients/:clientId` | Single client detail (sub-page of Clients) |
| 5 | Compliance | `/compliance` | Calendar view, overdue/soon/filed lists, bulk update |
| 6 | Documents | `/documents` | Document table per client, upload area, chase log |
| 7 | Notices | `/notices` | Notice table, AI draft panel, approval workflow |
| 8 | Invoices | `/invoices` | Invoice list, OCR upload, Tally push |
| 9 | GST Recon | `/gst-recon` | Trigger recon, results table, mismatch drill-down |
| 10 | MIS Reports | `/mis` | Report list, preview, generate/distribute |
| 11 | Regulatory Updates | `/updates` | Updates feed, client broadcast |
| 12 | Settings | `/settings` | Firm profile, users, billing, audit log |

---

## Navigation (10 items, left sidebar)

```
Dashboard → /overview
Clients → /clients
Compliance → /compliance
Documents → /documents
Notices → /notices
Invoices → /invoices
GST Recon → /gst-recon
MIS Reports → /mis
Updates → /updates
Settings → /settings
```

- Header title = active menu label via `titleForPath()` from `src/config/nav.js`
- Pages NEVER render their own `<h1>` — header derives title from NAV config
- Sidebar reads same NAV config — labels can never drift

---

## First Screen

- **Logged out:** → Login page (`/login`)
- **Logged in:** → Dashboard (`/overview`)

---

## Auth Flow

```
Login (Supabase Auth, canonical Pucho Login.jsx)
  → Supabase Edge Function auth-login
  → JWT + user session
  → Redirect to /overview
  → ProtectedRoute wraps all /app/* routes
  → Unauthenticated access → redirect to /login
  → Session expires → auto-redirect to /login
```

---

## Core Journeys (3)

### Journey 1: Notice Response

```
Gmail triggers WF-25 (New Notice Intake)
  → Notice appears in Notices table with status "Pending"
  → Staff clicks notice row → Notice detail view opens
  → Staff clicks "Generate Draft"
    → triggers WF-26 (Notice AI Draft Response) via pucho-proxy
    → Loading spinner shown
    → AI draft displayed inline
  → Staff reviews, edits draft text
  → Staff clicks "Approve & Send"
    → triggers WF-27 (Notice Response Approval & Dispatch) via pucho-proxy
    → Dispatched via Gmail/WhatsApp per firmSettings
    → Status updates to "Sent"
  → WF-28 (Notice Status Update) runs on schedule
  → Response logged in noticeResponseLog table
```

**Bug fixes in this journey:**
- Bug #3: AI draft text sourced from WF-26 response, never hardcoded
- Bug #4: Legal authority name sourced from `firmSettings.authority_name`, not hardcoded

### Journey 2: GST Reconciliation

```
Staff clicks "Trigger Recon" button on GST Recon page
  → triggers WF-16 (Trigger GST Reconciliation Run) via pucho-proxy
  → Status shows "Running" with progress indicator
  → WF-17 (Match GSTR-2B with Books) runs automatically
  → WF-18 (Generate Recon Mismatch Report) runs automatically
  → Results render in table:
    - Vendor name, GSTR-2B amount, books amount, match %, ITC at risk
  → Staff clicks mismatch row → drill-down to gstReconDetails
  → ITC at risk metric uses reverse delta:
    - Decrease in ITC at risk = green (good)
    - Increase in ITC at risk = red (bad)
```

**Bug fixes in this journey:**
- Bug #2: ITC at risk uses reverse deltaColor
- Bug #5: Dashboard KPI totals match sum of gstReconDetails detail rows exactly

### Journey 3: Document Chase

```
Staff navigates to Documents page
  → Selects client from dropdown
  → Selects document type (e.g., "Bank Statement", "ITR Acknowledgement")
  → Clicks "Request Document"
    → triggers WF-20 (Document Request & WhatsApp) via pucho-proxy
    → WhatsApp message sent to client
    → Document status = "Pending"
    → Entry created in documentChaseLog
  → WF-21 (Document Chase Escalation) runs daily at 10AM
    → Unsubmitted documents escalated
    → Second WhatsApp reminder sent
    → chaseLog updated with each action
  → Client uploads document via WhatsApp link or staff uploads on their behalf
  → Drag-and-drop upload → Supabase Storage (UUID rename, MIME check)
    → Status = "Submitted"
    → Staff reviews → "Approved" or "Rejected"
```

---

## Workflow Wiring

**38 total workflow references across all modules:**

### Webhook-triggered (23 — callable from UI via Edge Function proxy)

| Priority | Count | Workflows |
|---|---|---|
| P0 | 14 | WF-3, 16, 17, 18, 20, 26, 27, 30, 31, 36, 40, 42, 43, 47 |
| P1 | 3 | WF-5, 33, 38 |
| P2 | 6 | WF-6, 8, 23, 24, 34, 41 |

### Schedule/Gmail/Sheets-triggered (15 — fire autonomously)

WF-1, 2, 4, 7, 9, 10, 11, 12, 13, 14, 19, 21, 22, 25, 28, 29, 32, 35, 37, 39, 44, 45, 46, 48, 49, 50

### Per-module wiring (UI-callable webhook workflows only)

| Module | Workflow | Trigger |
|---|---|---|
| Dashboard | WF-3 | Manual "Refresh Stats" button |
| Clients | WF-5 | "Add Client" form submit |
| Compliance | — | (Schedule-triggered only: WF-10, 11, 12) |
| Documents | WF-20 | "Request Document" button |
| | WF-23 | "Bulk Request" |
| | WF-24 | Document received confirmation |
| Notices | WF-26 | "Generate Draft" button |
| | WF-27 | "Approve & Send" button |
| Invoices | WF-30 | Invoice upload (OCR) |
| | WF-31 | "Push to Tally" button |
| | WF-33 | "Generate Invoice" from template |
| | WF-34 | Bulk invoice processing |
| GST Recon | WF-16 | "Trigger Recon" button |
| | WF-17 | Auto-fires after WF-16 |
| | WF-18 | Auto-fires after WF-17 |
| MIS Reports | WF-36 | "Email Report" button |
| | WF-38 | Custom report builder |
| Regulatory | WF-40 | "Broadcast" button |
| | WF-41 | Impact analysis |
| Settings | WF-42 | Firm settings save |
| | WF-43 | Role/permission update |
| | WF-6 | Client profile update |
| | WF-8 | Subscription renewal |

---

## Empty / Loading / Error States

| State | Implementation |
|---|---|
| **Initial load** | Skeleton loader (pulsing gray rectangles matching card/table shapes) on every page |
| **Empty table** | `<EmptyState>` component: illustration + descriptive text + CTA button ("Add your first client", "Upload first invoice", etc.) |
| **Dashboard KPIs (no data)** | "—" displayed instead of "0" — avoids misleading zero values |
| **Notice AI draft loading** | Loading spinner inside draft panel while WF-26 runs |
| **Notice AI draft error** | "Failed to generate draft" message + "Retry" button |
| **Recon in progress** | Pulsing status pill "Running" + disabled "Trigger Recon" button |
| **Recon failed** | Error card with retry button |
| **Upload error** | sonner toast: "Upload failed — file must be PDF/JPG/PNG under 25MB" |
| **Complex widget crash** | `<ErrorBoundary>` with generic "Something went wrong" + "Try again" button |

---

## Redirects

| Condition | Redirect |
|---|---|
| Unauthenticated user on any app route | → `/login` |
| Authenticated user on `/login` | → `/overview` |
| Invalid route | → `/overview` |
| Session expired during app use | → `/login` |

---

## Responsive Breakpoints

| Breakpoint | Layout |
|---|---|
| ≥ 1440px (Desktop) | Full sidebar + 4-column stat grids + full table |
| 768-1439px (Tablet) | Collapsible sidebar + 2-column stat grids + horizontal-scroll tables |
| < 768px (Mobile) | Hamburger sidebar overlay + 1-column stat grids + horizontal-scroll tables |

---

## Bug Fix Cross-Reference (7 audit bugs)

| Bug | Severity | Journeys Affected | Fix |
|---|---|---|---|
| #1 Inverted overdue logic | P0 | Compliance calendar, Dashboard notices | Red for overdue, amber for due-soon, green for filed |
| #2 Green on bad metrics | P0 | Dashboard KPIs, Recon ITC tile | deltaColor() — reverse logic for negative metrics |
| #3 Hardcoded AI notice drafts | P0 | Notice response journey | Draft fetched from WF-26, never hardcoded |
| #4 Wrong legal authority name | P1 | Notice response journey | Sourced from `firmSettings.authority_name` |
| #5 Non-reconciling GST numbers | P1 | Recon journey | Dashboard KPI totals = sum of detail rows |
| #6 Indian number formatting | P1 | Dashboard, Invoices | `toLocaleString('en-IN')` on all ₹ values |
| #7 Missing audit trail | P1 | All mutation journeys | Every change writes to `auditLog` table |