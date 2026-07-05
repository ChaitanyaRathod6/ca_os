# 05 — Backend Schema

## CA Practice OS v2

---

## Mode

**GREENFIELD** — fresh Supabase Postgres database. Google Sheets retained as Pucho workflow data layer. Supabase serves as the UI's read/write source. `sheet-sync` Edge Function keeps them synchronized (15-min cron) until full migration.

---

## Tables (16)

### 1. clients
```sql
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_name TEXT NOT NULL,
  pan TEXT,
  gstin TEXT,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  services TEXT[],
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 2. compliance_items
```sql
CREATE TABLE compliance_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  due_date DATE NOT NULL,
  frequency TEXT,
  status TEXT DEFAULT 'pending',
  filed_date DATE,
  authority TEXT,
  section TEXT,
  assigned_to UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 3. notices
```sql
CREATE TABLE notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  department TEXT NOT NULL,
  section TEXT,
  notice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  status TEXT DEFAULT 'pending',
  priority TEXT DEFAULT 'medium',
  description TEXT,
  assigned_to UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 4. documents
```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT,
  requested_date DATE,
  due_date DATE,
  status TEXT DEFAULT 'pending',
  file_url TEXT,
  uploaded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 5. mis_reports
```sql
CREATE TABLE mis_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  month TEXT NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT now(),
  status TEXT DEFAULT 'generated',
  highlights TEXT[],
  file_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 6. invoices
```sql
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  invoice_no TEXT,
  date DATE,
  amount INTEGER DEFAULT 0,
  tax_amount INTEGER DEFAULT 0,
  total INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',
  ocr_data JSONB,
  tally_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 7. regulatory_updates
```sql
CREATE TABLE regulatory_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT,
  source TEXT,
  published_date DATE,
  affected_clients TEXT[],
  is_broadcasted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 8. firm_settings
```sql
CREATE TABLE firm_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_name TEXT,
  pan TEXT,
  gstin TEXT,
  address TEXT,
  logo_url TEXT,
  authority_name TEXT,
  default_currency TEXT DEFAULT 'INR',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 9. firm_billing
```sql
CREATE TABLE firm_billing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credits_used INTEGER DEFAULT 0,
  credits_total INTEGER DEFAULT 0,
  billed_amount INTEGER DEFAULT 0,
  rate_per_credit INTEGER DEFAULT 0,
  billing_month TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 10. gst_recon_runs
```sql
CREATE TABLE gst_recon_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_date TIMESTAMPTZ DEFAULT now(),
  status TEXT DEFAULT 'pending',
  matched_count INTEGER DEFAULT 0,
  mismatched_count INTEGER DEFAULT 0,
  gstr2b_count INTEGER DEFAULT 0,
  books_count INTEGER DEFAULT 0,
  itc_at_risk INTEGER DEFAULT 0,
  duration_sec INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 11. service_subscriptions
```sql
CREATE TABLE service_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  price INTEGER DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 12. audit_log
```sql
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMPTZ DEFAULT now(),
  workflow_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  old_value JSONB,
  new_value JSONB,
  user_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 13. billing_ledger
```sql
CREATE TABLE billing_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  invoice_no TEXT,
  amount INTEGER DEFAULT 0,
  tax INTEGER DEFAULT 0,
  total INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',
  sent_date DATE,
  paid_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 14. document_chase_log
```sql
CREATE TABLE document_chase_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT now(),
  channel TEXT,
  message TEXT,
  response TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 15. gst_recon_details
```sql
CREATE TABLE gst_recon_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES gst_recon_runs(id) ON DELETE CASCADE,
  vendor_name TEXT,
  vendor_gstin TEXT,
  invoice_no TEXT,
  invoice_date DATE,
  taxable_value INTEGER DEFAULT 0,
  tax_amount INTEGER DEFAULT 0,
  books_amount INTEGER DEFAULT 0,
  books_tax INTEGER DEFAULT 0,
  match_status TEXT DEFAULT 'pending',
  difference INTEGER DEFAULT 0,
  action_taken TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 16. notice_response_log
```sql
CREATE TABLE notice_response_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id UUID REFERENCES notices(id) ON DELETE CASCADE,
  response_date TIMESTAMPTZ DEFAULT now(),
  draft_text TEXT,
  approved_by UUID,
  dispatched_to TEXT,
  dispatch_method TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Deferred to v3
- `staff_performance` — weekly staff metrics (WF-46)
- `system_health` — monitoring time-series (WF-50)

---

## Foreign Key Relationships (8)

| Child Table | Column | Parent Table |
|---|---|---|
| compliance_items | client_id | clients.id |
| notices | client_id | clients.id |
| documents | client_id | clients.id |
| invoices | client_id | clients.id |
| service_subscriptions | client_id | clients.id |
| billing_ledger | client_id | clients.id |
| gst_recon_details | run_id | gst_recon_runs.id |
| document_chase_log | document_id | documents.id |
| notice_response_log | notice_id | notices.id |

---

## RLS Policies (64 total)

### Role Tiers (3)

| Role | Scope |
|---|---|
| **owner** | Full CRUD on all tables within `client_id` scope |
| **manager** | CRUD on own assignments; read on firm-wide data within `client_id` |
| **staff** | Read on assigned items; limited write on own task updates |

### Policy Template (per table, per role, per operation)

```sql
-- Example: clients table, owner SELECT
CREATE POLICY "owner_select_clients" ON clients
  FOR SELECT USING (auth.uid() = owner_id);

-- Example: compliance_items, staff UPDATE (own assignments only)
CREATE POLICY "staff_update_compliance" ON compliance_items
  FOR UPDATE USING (auth.uid() = assigned_to)
  WITH CHECK (auth.uid() = assigned_to);
```

All policies scoped by `auth.uid()` ownership AND `client_id` match. Cross-tenant access returns 403.

---

## Storage Buckets (4)

| Bucket | Access | Purpose |
|---|---|---|
| `documents` | Private, RLS-gated signed URLs | Client document uploads |
| `invoices` | Private, RLS-gated | Invoice file uploads |
| `reports` | Private, RLS-gated | Generated MIS reports |
| `firm-assets` | Private, RLS-gated | Firm logo, branding assets |

Upload rules: MIME + size validation server-side, UUID rename, 5MB images / 25MB documents.

---

## Edge Functions (5)

### 1. pucho-proxy
```
POST /functions/v1/pucho-proxy
Body: { action: string, payload: object }
  → Validates body with Zod (action enum, payload shape per workflow)
  → Verifies Supabase JWT session
  → Scopes by client_id
  → Rate-limits 10/min/user
  → Forwards to correct Pucho webhook URL (server-side env, never returned)
  → Returns { success: true, data: {...} } or generic error
```

### 2. auth-login
```
POST /functions/v1/auth-login
Body: { email: string, password: string }
  → Supabase Auth sign-in
  → Returns { success: true, user: {...}, session: {...} }
  → Rate-limit: 5/15min/IP
```

### 3. auth-register
```
POST /functions/v1/auth-register
Body: { email, password, firm_name, contact_name }
  → Creates Supabase Auth user
  → Creates firm_settings row
  → Returns { success: true, user: {...} }
  → Rate-limit: 5/15min/IP
```

### 4. sheet-sync
```
Scheduled (cron, every 15 min)
  → Reads all 18 Google Sheets via service account
  → Writes to corresponding Supabase tables
  → Logs sync status to system_health (when available)
```

### 5. export-report
```
POST /functions/v1/export-report
Body: { type: 'csv'|'pdf', table: string, filters: object }
  → Generates CSV/PDF from Supabase queries
  → Returns signed URL to file in reports bucket
  → Rate-limit: 60/min/IP
```

---

## Webhook URL Environment Variables (23 total)

All stored in Supabase Edge Function environment — never VITE_ prefixed, never returned to client.

### P0 Webhook URLs (14)

| Variable | Workflow | Trigger |
|---|---|---|
| `PUCHO_WF03_URL` | Quick Stats Refresh | Schedule 30min + manual Dashboard trigger |
| `PUCHO_WF16_URL` | Trigger GST Reconciliation Run | Webhook |
| `PUCHO_WF17_URL` | Match GSTR-2B with Books | Webhook |
| `PUCHO_WF18_URL` | Generate Recon Mismatch Report | Webhook |
| `PUCHO_WF20_URL` | Document Request & WhatsApp | Webhook |
| `PUCHO_WF26_URL` | Notice AI Draft Response | Webhook |
| `PUCHO_WF27_URL` | Notice Response Approval & Dispatch | Webhook |
| `PUCHO_WF30_URL` | Invoice OCR & Data Extraction | Webhook |
| `PUCHO_WF31_URL` | Invoice Push to Tally | Webhook |
| `PUCHO_WF36_URL` | MIS Report Email Distribution | Webhook |
| `PUCHO_WF40_URL` | Regulatory Client Broadcast | Webhook |
| `PUCHO_WF42_URL` | Firm Settings Sync | Webhook |
| `PUCHO_WF43_URL` | User Role & Permission Update | Webhook |
| `PUCHO_WF47_URL` | WhatsApp Communication Router | Webhook |

### P1 Webhook URLs (3)

| Variable | Workflow | Trigger |
|---|---|---|
| `PUCHO_WF05_URL` | New Client Onboarding | Webhook |
| `PUCHO_WF33_URL` | Invoice Generation from Template | Webhook |
| `PUCHO_WF38_URL` | Custom Report Builder | Webhook |

### P2 Webhook URLs (6)

| Variable | Workflow | Trigger |
|---|---|---|
| `PUCHO_WF06_URL` | Client Profile Update Sync | Webhook |
| `PUCHO_WF08_URL` | Subscription Renewal | Webhook |
| `PUCHO_WF23_URL` | Bulk Document Request | Webhook |
| `PUCHO_WF24_URL` | Document Received Confirmation | Webhook |
| `PUCHO_WF34_URL` | Bulk Invoice Processing | Webhook |
| `PUCHO_WF41_URL` | Regulatory Impact Analysis | Webhook |

---

## Sensitive Fields

- `firm_settings.pan`, `firm_settings.gstin` — stored in Supabase, RLS-gated
- No payment/card data stored (payment gateway out of scope for v1)
- All Pucho webhook URLs and API keys — server-side Edge Function env only

---

## Source of Record

- **UI reads/writes:** Supabase Postgres (RLS-gated)
- **Workflows read/write:** Google Sheets (18 GIDs)
- **Sync bridge:** `sheet-sync` Edge Function (15-min cron)
- **Future (v3):** Workflows write directly to Supabase via `pucho-proxy`