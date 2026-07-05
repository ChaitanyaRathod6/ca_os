# 01 — Product Requirements Document (PRD)

## CA Practice OS v2 — Indian CA Firm Management Platform

**Tagline:** One dashboard to manage your entire CA practice — compliance, notices, documents, GST, invoicing, and client communication.

---

## Problem

Indian CA firms (MSME segment, 2-15 partners) manage compliance, notices, documents, GST reconciliation, invoicing, and client communication across fragmented tools — Excel, WhatsApp, email, Tally. Missed deadlines, lost notices, and manual reconciliation cost firms ₹2-5L/year in penalties and lost billings.

---

## Target User

CA partners and staff at small-to-mid Indian CA firms (MSME segment). Partners need a dashboard to see firm health at a glance. Staff need task-level views for compliance filing, document chasing, and notice response.

---

## Core Features — Must Have (10 modules)

1. **Dashboard** — KPI tiles (clients, open notices, pending documents, firm credits), notice table with AI draft status, GSTR-2B vs books recon chart, firm health bar
2. **Clients** — client list with search/sort/paginate, client profile with services and status, add/edit client form
3. **Compliance** — deadline calendar (monthly grid, color-coded), overdue detection with correct logic, bulk status update
4. **Documents** — document requests via WhatsApp (WF-20), automated chase escalation (WF-21), drag-and-drop upload area, chase log timeline
5. **Notices** — AI draft responses via Pucho (WF-26), approval workflow (WF-27), dispatch via Gmail/WhatsApp, response log
6. **Invoices** — OCR extraction (WF-30), push to Tally (WF-31), payment status tracking, Indian number formatting
7. **GST Reconciliation** — trigger GSTR-2B vs books matching (WF-16/17/18), mismatch drill-down with vendor-level details, ITC at risk tracking
8. **MIS Reports** — monthly report generation (WF-35), email distribution (WF-36), report preview with highlights
9. **Regulatory Updates** — change detection (WF-39), client broadcast via WhatsApp (WF-40)
10. **Settings** — firm profile, user management (3 roles: owner/manager/staff), billing ledger, audit log

**Pucho Workflows:** 23 P0 workflows (6 agentic + 17 support) across all modules. Total 50 workflows across P0/P1/P2 priorities.

---

## Nice to Have (v2)

- Staff performance dashboard (WF-46)
- System health monitoring (WF-50)
- Client portal with self-service document upload

---

## Out of Scope (v1)

- Mobile app
- Payment gateway integration
- Multi-firm aggregation (single firm per instance)
- Tally/Miracle direct database integration (uses API only)

---

## User Stories

1. As a **CA partner**, I want to see all open notices, pending documents, and compliance deadlines on a single dashboard so that I can assess firm health in 30 seconds.
2. As a **CA partner**, I want AI to draft notice responses from Gmail intake so that I save 2-3 hours per notice.
3. As a **staff member**, I want automated document chase via WhatsApp so that clients submit documents before deadlines.
4. As a **staff member**, I want to trigger GST reconciliation with one click so that I don't manually compare GSTR-2B with books.
5. As a **CA partner**, I want a monthly MIS report auto-generated and emailed so that I have client-ready deliverables without manual effort.
6. As a **staff member**, I want OCR to extract invoice data and push to Tally so that I eliminate manual data entry.
7. As a **firm admin**, I want to manage user roles and see an audit log so that I maintain accountability across the firm.
8. As a **CA partner**, I want regulatory updates detected and broadcast to affected clients so that I'm seen as proactive.
9. As a **staff member**, I want a compliance calendar with color-coded deadlines so that I never miss a filing.
10. As a **client**, I want to receive WhatsApp notifications for document requests and notice updates so that I respond faster.

---

## Success Metrics (numeric)

| Metric | Current | Target |
|---|---|---|
| Notice response time | 3-5 days | < 24 hours |
| Compliance filing rate | ~90% | > 98% on-time |
| Document collection rate | ~50% | > 80% within 3 days |
| GST recon time per run | 2-4 hours | < 10 minutes |
| Monthly MIS generation | 3-4 hours | < 5 minutes |
| Invoice processing time | 15-20 min | < 2 minutes per invoice |
| Dashboard load time | N/A | < 2 seconds |