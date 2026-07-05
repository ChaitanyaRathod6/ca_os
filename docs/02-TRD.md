# 02 — Technical Requirements Document (TRD)

## CA Practice OS v2

---

## Stack (fixed per pucho-secure-build)

| Layer | Technology |
|---|---|
| **Frontend** | React 18 + Vite 5 + Tailwind CSS 3 + Ant Design 5 |
| **Backend / DB / Auth** | Supabase (Postgres, Row-Level Security, Supabase Auth) |
| **Automation** | Pucho AI Studio — 50 workflows called via Edge Function proxy |
| **Hosting** | Vercel (frontend) + Supabase (backend) |

---

## Integrations

| System | Connection | Purpose | Priority |
|---|---|---|---|
| Google Sheets | OAuth2 | All 18 sheets as Pucho workflow data layer | P0 |
| Gmail | OAuth2 | Notice intake (WF-25), email dispatch (WF-27, WF-36, WF-44) | P0 |
| WhatsApp Business | API Key / Phone ID | Client communication (WF-20, WF-40, WF-47) | P0 |
| Tally | Tally Setu / API | GST recon data, invoice push, MIS report data | P0 |
| Google Drive | OAuth2 | File storage, document uploads | P1 |
| Google Calendar | OAuth2 | Compliance calendar sync (WF-12) | P1 |
| Pucho AI LLM | Built-in | AI text generation (WF-26, WF-38) | P0 |
| Pucho AI OCR | Built-in | Invoice extraction (WF-30), notice PDF parsing | P0 |
| Supabase Auth | JWT | Authentication | P0 |
| Supabase Storage | RLS-gated | File uploads (4 buckets) | P0 |

---

## Tenancy

Multi-tenant — scoped by `client_id`. Every RLS policy, every Supabase query, and every Edge Function proxy call is scoped. Cross-tenant access returns 403.

---

## Key Libraries (per pucho-frontend §9)

```
react-router-dom, recharts, framer-motion, lucide-react, sonner,
date-fns, clsx, tailwind-merge, react-error-boundary, react-hook-form,
@hookform/resolvers, zod, @tanstack/react-table, antd, @ant-design/icons,
papaparse (CSV, demo-only)
```

---

## Environment Variables (18 total)

### Client-side (VITE_ — exposed to browser, RLS-gated)
```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
VITE_PUCHO_PROXY_URL
```

### Server-side (Edge Function env only — never VITE_ prefixed)
```
SUPABASE_SERVICE_ROLE_KEY
PUCHO_WFxx_URL (x23 — see Backend Schema for full list)
GOOGLE_SERVICE_ACCOUNT
WHATSAPP_API_KEY
TALLY_API_KEY
```

---

## Database

16 tables in Supabase Postgres (see Backend Schema for full DDL). Two tables deferred to v3: `staff_performance`, `system_health`.

### Google Sheets → Supabase Migration Path

1. **Current state (v1):** UI reads Google Sheets CSV directly in browser (public sheet, `papaparse`) — demo-only, security risk
2. **Phase 3:** One-time seed — read all 18 sheets via Edge Function `sheet-sync` using Google service account, write to Supabase tables
3. **Phase 3+:** Cron job (15-min interval) — `sheet-sync` Edge Function keeps Supabase in sync with Sheets until full migration
4. **Future (v3):** Full migration — Pucho workflows write directly to Supabase via Edge Function, Google Sheets retired

---

## Edge Functions (5)

| Function | Purpose | Rate Limit |
|---|---|---|
| `pucho-proxy` | Routes UI calls → correct Pucho webhook (holds URLs server-side) | 10/min/user |
| `auth-login` | Supabase Auth sign-in, returns JWT + user | 5/15min/IP |
| `auth-register` | Sign-up with firm profile | 5/15min/IP |
| `sheet-sync` | Google Sheets → Supabase sync (cron, 15min) | Internal |
| `export-report` | CSV/PDF generation from Supabase queries | 60/min/IP |

---

## Security (per pucho-secure-build, all 11 controls)

1. Secrets server-side only (no VITE_ prefix on keys/webhook URLs)
2. Rate limiting on all Edge Functions
3. Zod validation server-side in every Edge Function
4. RLS on all 16 tables, client_id scoping
5. Supabase Auth hardening (token expiry, httpOnly refresh, lockout)
6. CORS whitelist (exact Vercel origin, no wildcard)
7. Security headers (CSP, X-Frame-Options, nosniff, HSTS, Referrer-Policy)
8. File upload safety (MIME+size check, UUID rename, private bucket, signed URLs)
9. No error leakage (generic messages, request ID, Sentry logging)
10. LLM/webhook trust (validate WF-26 output shape, escape HTML)
11. Pucho-native (per-user call budget, webhook signing verification)

---

## Constraints

- Desktop-first (tablet/mobile responsive via Tailwind breakpoints)
- Indian MSME context (₹ via `toLocaleString('en-IN')`, Indian names/addresses)
- Single firm per instance (no multi-firm aggregation in v1)
- No on-prem deployment (cloud-only: Vercel + Supabase)
- Free-tier friendly where possible (Supabase free tier adequate for single-firm usage)

---

## Pucho Skills Applied

| Skill | Scope |
|---|---|
| `pucho-automation-architect` | 50 workflow JSONs → Pucho AI Studio import |
| `pucho-frontend` | All 10 module UIs, login page, branding badge |
| `pucho-secure-build` | Schema, RLS, Edge Functions, hardening checklist |