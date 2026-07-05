-- 001_schema.sql
-- CA Practice OS v2 — Initial Schema
-- 16 tables with PKs, FKs, defaults, triggers, indexes

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- TABLE 1: clients
-- ============================================================
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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
CREATE INDEX idx_clients_owner ON clients(owner_id);
CREATE INDEX idx_clients_status ON clients(status);

-- ============================================================
-- TABLE 2: compliance_items
-- ============================================================
CREATE TABLE compliance_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  due_date DATE NOT NULL,
  frequency TEXT,
  status TEXT DEFAULT 'pending',
  filed_date DATE,
  authority TEXT,
  section TEXT,
  assigned_to UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_compliance_client ON compliance_items(client_id);
CREATE INDEX idx_compliance_due ON compliance_items(due_date);
CREATE INDEX idx_compliance_status ON compliance_items(status);

-- ============================================================
-- TABLE 3: notices
-- ============================================================
CREATE TABLE notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  department TEXT NOT NULL,
  section TEXT,
  notice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  status TEXT DEFAULT 'pending',
  priority TEXT DEFAULT 'medium',
  description TEXT,
  assigned_to UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_notices_client ON notices(client_id);
CREATE INDEX idx_notices_due ON notices(due_date);
CREATE INDEX idx_notices_status ON notices(status);

-- ============================================================
-- TABLE 4: documents
-- ============================================================
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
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
CREATE INDEX idx_documents_client ON documents(client_id);
CREATE INDEX idx_documents_status ON documents(status);

-- ============================================================
-- TABLE 5: mis_reports
-- ============================================================
CREATE TABLE mis_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT now(),
  status TEXT DEFAULT 'generated',
  highlights TEXT[],
  file_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_mis_owner ON mis_reports(owner_id);

-- ============================================================
-- TABLE 6: invoices
-- ============================================================
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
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
CREATE INDEX idx_invoices_client ON invoices(client_id);
CREATE INDEX idx_invoices_status ON invoices(status);

-- ============================================================
-- TABLE 7: regulatory_updates
-- ============================================================
CREATE TABLE regulatory_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT,
  source TEXT,
  published_date DATE,
  affected_clients TEXT[],
  is_broadcasted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_regulatory_owner ON regulatory_updates(owner_id);

-- ============================================================
-- TABLE 8: firm_settings
-- ============================================================
CREATE TABLE firm_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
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

-- ============================================================
-- TABLE 9: firm_billing
-- ============================================================
CREATE TABLE firm_billing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credits_used INTEGER DEFAULT 0,
  credits_total INTEGER DEFAULT 0,
  billed_amount INTEGER DEFAULT 0,
  rate_per_credit INTEGER DEFAULT 0,
  billing_month TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_firm_billing_owner ON firm_billing(owner_id);

-- ============================================================
-- TABLE 10: gst_recon_runs
-- ============================================================
CREATE TABLE gst_recon_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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
CREATE INDEX idx_recon_owner ON gst_recon_runs(owner_id);
CREATE INDEX idx_recon_client ON gst_recon_runs(client_id);

-- ============================================================
-- TABLE 11: service_subscriptions
-- ============================================================
CREATE TABLE service_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  price INTEGER DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_subs_client ON service_subscriptions(client_id);

-- ============================================================
-- TABLE 12: audit_log
-- ============================================================
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ DEFAULT now(),
  workflow_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  old_value JSONB,
  new_value JSONB,
  user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_audit_owner ON audit_log(owner_id);
CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id);

-- ============================================================
-- TABLE 13: billing_ledger
-- ============================================================
CREATE TABLE billing_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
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
CREATE INDEX idx_billing_client ON billing_ledger(client_id);
CREATE INDEX idx_billing_status ON billing_ledger(status);

-- ============================================================
-- TABLE 14: document_chase_log
-- ============================================================
CREATE TABLE document_chase_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT now(),
  channel TEXT,
  message TEXT,
  response TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_chase_doc ON document_chase_log(document_id);

-- ============================================================
-- TABLE 15: gst_recon_details
-- ============================================================
CREATE TABLE gst_recon_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES gst_recon_runs(id) ON DELETE CASCADE,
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
CREATE INDEX idx_recon_detail_run ON gst_recon_details(run_id);

-- ============================================================
-- TABLE 16: notice_response_log
-- ============================================================
CREATE TABLE notice_response_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id UUID NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
  response_date TIMESTAMPTZ DEFAULT now(),
  draft_text TEXT,
  approved_by UUID REFERENCES auth.users(id),
  dispatched_to TEXT,
  dispatch_method TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_response_notice ON notice_response_log(notice_id);

-- ============================================================
-- Auto-updated_at trigger function
-- ============================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables with updated_at column
CREATE TRIGGER set_updated_at_clients BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
CREATE TRIGGER set_updated_at_compliance BEFORE UPDATE ON compliance_items FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
CREATE TRIGGER set_updated_at_notices BEFORE UPDATE ON notices FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
CREATE TRIGGER set_updated_at_documents BEFORE UPDATE ON documents FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
CREATE TRIGGER set_updated_at_invoices BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
CREATE TRIGGER set_updated_at_firm_settings BEFORE UPDATE ON firm_settings FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
CREATE TRIGGER set_updated_at_firm_billing BEFORE UPDATE ON firm_billing FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
CREATE TRIGGER set_updated_at_subscriptions BEFORE UPDATE ON service_subscriptions FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
CREATE TRIGGER set_updated_at_billing BEFORE UPDATE ON billing_ledger FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();