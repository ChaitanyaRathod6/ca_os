-- 019_reset_firm_billing.sql
-- Drop old firm_billing table and recreate with data from Google Sheets export
-- App uses firmBilling store key, reads plan/cost_per_credit/billing_month/period
-- Google Sheet col 'month' mapped to 'billing_month' (app copies to 'period' via normalizeRow)

DROP TABLE IF EXISTS firm_billing CASCADE;

CREATE TABLE firm_billing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  billing_month TEXT,
  credits_used INTEGER DEFAULT 0,
  credits_total INTEGER DEFAULT 0,
  billed_amount INTEGER DEFAULT 0,
  rate_per_credit INTEGER DEFAULT 0,
  plan TEXT DEFAULT 'Professional',
  cost_per_credit INTEGER DEFAULT 0,
  invoice_no TEXT,
  status TEXT DEFAULT 'pending',
  payment_date DATE,
  payment_mode TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_firm_billing_owner ON firm_billing(owner_id);

ALTER TABLE firm_billing ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_firm_billing" ON firm_billing
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_firm_billing" ON firm_billing
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_firm_billing" ON firm_billing
  FOR ALL USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
  )
  WITH CHECK (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
  );

ALTER TABLE firm_billing REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE firm_billing;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_firm_billing BEFORE UPDATE ON firm_billing FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO firm_billing
  (id, owner_id, billing_month, credits_used, credits_total, billed_amount, rate_per_credit, plan, cost_per_credit, invoice_no, status, payment_date, payment_mode, created_at, updated_at)
VALUES
  ('fbb3e720-ea51-42f6-afad-1824eb0ab2fd'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Jan', 162, 1000, 4710, 10, 'Professional', 0, 'CA-2026-001', 'Paid', '2026-05-21', 'UPI', now(), now()),
  ('679b9e07-ea5f-477c-9ae7-86c7bc23e9e2'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Feb', 348, 1000, 2227, 10, 'Professional', 0, 'CA-2026-002', 'Paid', '2026-03-10', 'NEFT', now(), now()),
  ('f056fe29-f8a9-4454-abaf-0ef6a4504717'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Mar', 272, 1000, 3050, 10, 'Professional', 0, 'CA-2026-003', 'Paid', '2026-01-08', 'UPI', now(), now()),
  ('a72fd4eb-1e40-45e4-a8ef-dface7ae9152'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Apr', 341, 1000, 3137, 10, 'Professional', 0, 'CA-2026-004', 'Paid', '2026-05-18', 'NEFT', now(), now()),
  ('ccbe54af-f8c1-4e6a-a7b8-a63db2a8dfa5'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-May', 359, 1000, 2581, 10, 'Professional', 0, 'CA-2026-005', 'Paid', '2026-03-12', 'RTGS', now(), now()),
  ('c20f5a54-7ea2-4dd8-be00-7fa067e23d9a'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Jun', 299, 1000, 1810, 10, 'Professional', 0, 'CA-2026-006', 'Paid', '2026-03-18', 'RTGS', now(), now()),
  ('7559f05b-7653-445b-a396-e765db165c6b'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Jul', 115, 1000, 1209, 10, 'Professional', 0, NULL, 'Pending', NULL, 'RTGS', now(), now()),
  ('3515ee24-cf2b-4f51-b2a0-d3b8e6dc872a'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Aug', 316, 1000, 2225, 10, 'Professional', 0, NULL, 'Pending', NULL, 'NEFT', now(), now()),
  ('6d37f8db-9e78-494a-9d39-6e5977f46650'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Sep', 371, 1000, 2451, 10, 'Professional', 0, NULL, 'Pending', NULL, 'NEFT', now(), now()),
  ('75884d5c-bd25-4e07-a829-978bb9c4d120'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Oct', 388, 1000, 4345, 10, 'Professional', 0, NULL, 'Pending', NULL, 'Cheque', now(), now()),
  ('c9243ab9-c25b-4e14-bc49-f58808b49034'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Nov', 234, 1000, 2524, 10, 'Professional', 0, NULL, 'Pending', NULL, 'RTGS', now(), now()),
  ('7fb23d09-79c3-4ef8-96b9-91167dbc4318'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-Dec', 371, 1000, 1211, 10, 'Professional', 0, NULL, 'Pending', NULL, 'NEFT', now(), now());
