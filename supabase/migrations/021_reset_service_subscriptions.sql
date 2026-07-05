-- 021_reset_service_subscriptions.sql
-- Drop old service_subscriptions table and recreate with data from Google Sheets export
-- App uses serviceSubscriptions store, FK_NAME_RESOLVE on client_id -> client
-- Google Sheet 'service' -> 'service_name' (SNAKE_TO_CAMEL maps service_name -> service)
-- client_id as integer in Google Sheet -> TEXT FK in app
-- Added payment_status and auto_renew columns

DROP TABLE IF EXISTS service_subscriptions CASCADE;

CREATE TABLE service_subscriptions (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES clients(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  price INTEGER DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'active',
  payment_status TEXT DEFAULT 'Paid',
  auto_renew BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_subscriptions_owner ON service_subscriptions(owner_id);
CREATE INDEX idx_subscriptions_client ON service_subscriptions(client_id);

ALTER TABLE service_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_service_subscriptions" ON service_subscriptions
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_service_subscriptions" ON service_subscriptions
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_service_subscriptions" ON service_subscriptions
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

ALTER TABLE service_subscriptions REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE service_subscriptions;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_service_subscriptions BEFORE UPDATE ON service_subscriptions FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO service_subscriptions
  (id, owner_id, client_id, service_name, price, start_date, end_date, status, payment_status, auto_renew, created_at, updated_at)
VALUES
  ('s1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'GST Filing (Quarterly)', 1244160000, '2026-04-12', '2027-04-12', 'Pending', 'Paid', false, now(), now()),
  ('s2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '25', 'MIS Reporting', 48000, '2025-06-09', '2026-06-09', 'Pending', 'Paid', true, now(), now()),
  ('s3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '42', 'GST Filing (Quarterly)', 60000, '2025-06-05', '2026-06-05', 'Pending', 'Paid', false, now(), now()),
  ('s4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'GST Filing (Monthly)', 2000, '2026-03-13', '2027-03-13', 'Active', 'Paid', true, now(), now()),
  ('s5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '14', 'ITR Filing (Individual)', 18000, '2025-12-25', '2026-12-25', 'Pending', 'Paid', true, now(), now()),
  ('s6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '40', 'GST Filing (Quarterly)', 60000, '2025-12-14', '2026-12-14', 'Pending', 'Pending', true, now(), now()),
  ('s7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '42', 'ITR Filing (Individual)', 1500, '2025-11-04', '2026-11-04', 'Active', 'Paid', false, now(), now()),
  ('s8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '47', 'Notice Reply Drafting', 2000, '2025-06-15', '2026-06-15', 'Active', 'Pending', false, now(), now()),
  ('s9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '18', 'ROC Annual Filing', 8000, '2025-11-12', '2026-11-12', 'Active', 'Paid', false, now(), now()),
  ('s10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '39', 'ROC Annual Filing', 8000, '2025-06-16', '2026-06-16', 'Active', 'Paid', false, now(), now()),
  ('s11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'GST Reconciliation', 3500, '2026-04-27', '2027-04-27', 'Active', 'Paid', false, now(), now()),
  ('s12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'ITR Filing (Business)', 5000, '2025-12-20', '2026-12-20', 'Expired', 'Paid', true, now(), now()),
  ('s13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '30', 'ITR Filing (Business)', 5000, '2026-01-27', '2027-01-27', 'Active', 'Paid', false, now(), now()),
  ('s14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'ITR Filing (Individual)', 1500, '2025-10-25', '2026-10-25', 'Expired', 'Paid', false, now(), now()),
  ('s15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'GST Filing (Quarterly)', 5000, '2025-07-02', '2026-07-02', 'Active', 'Pending', true, now(), now()),
  ('s16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'MIS Reporting', 4000, '2025-11-11', '2026-11-11', 'Active', 'Paid', false, now(), now()),
  ('s17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '13', 'GST Reconciliation', 3500, '2025-12-22', '2026-12-22', 'Active', 'Paid', false, now(), now()),
  ('s18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '19', 'TDS Return (Quarterly)', 3000, '2025-08-20', '2026-08-20', 'Active', 'Paid', true, now(), now()),
  ('s19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '10', 'Notice Reply Drafting', 2000, '2025-08-07', '2026-08-07', 'Active', 'Paid', false, now(), now()),
  ('s20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '20', 'GST Filing (Quarterly)', 5000, '2025-06-21', '2026-06-21', 'Active', 'Paid', false, now(), now()),
  ('s21', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '28', 'MIS Reporting', 4000, '2026-01-25', '2027-01-25', 'Active', 'Paid', false, now(), now()),
  ('s22', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '50', 'Audit Services', 25000, '2025-12-24', '2026-12-24', 'Active', 'Paid', true, now(), now()),
  ('s23', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '6', 'GST Filing (Quarterly)', 5000, '2025-07-11', '2026-07-11', 'Active', 'Paid', true, now(), now()),
  ('s24', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '5', 'ITR Filing (Business)', 5000, '2025-12-03', '2026-12-03', 'Active', 'Pending', true, now(), now()),
  ('s25', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '39', 'MIS Reporting', 4000, '2026-03-01', '2027-03-01', 'Active', 'Pending', false, now(), now()),
  ('s26', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'ITR Filing (Individual)', 18000, '2025-10-09', '2026-10-09', 'Pending', 'Pending', true, now(), now()),
  ('s27', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '6', 'ITR Filing (Individual)', 1500, '2026-03-15', '2027-03-15', 'Active', 'Paid', false, now(), now()),
  ('s28', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'Notice Reply Drafting', 2000, '2026-03-27', '2027-03-27', 'Active', 'Paid', true, now(), now()),
  ('s29', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '45', 'GST Reconciliation', 3500, '2025-11-06', '2026-11-06', 'Active', 'Paid', true, now(), now()),
  ('s30', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'GST Reconciliation', 3500, '2026-01-14', '2027-01-14', 'Active', 'Paid', true, now(), now()),
  ('s31', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '30', 'GST Filing (Monthly)', 2000, '2025-08-20', '2026-08-20', 'Active', 'Paid', true, now(), now()),
  ('s32', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '10', 'GST Reconciliation', 3500, '2026-04-06', '2027-04-06', 'Active', 'Pending', true, now(), now()),
  ('s33', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '21', 'Notice Reply Drafting', 2000, '2026-01-02', '2027-01-02', 'Expired', 'Pending', true, now(), now()),
  ('s34', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '43', 'ITR Filing (Business)', 5000, '2025-11-30', '2026-11-30', 'Expired', 'Pending', false, now(), now()),
  ('s35', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '23', 'Notice Reply Drafting', 2000, '2025-12-05', '2026-12-05', 'Active', 'Paid', false, now(), now()),
  ('s36', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '40', 'ROC Annual Filing', 8000, '2025-09-04', '2026-09-04', 'Active', 'Paid', false, now(), now()),
  ('s37', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '33', 'ITR Filing (Business)', 5000, '2026-04-13', '2027-04-13', 'Active', 'Paid', true, now(), now()),
  ('s38', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '38', 'GST Filing (Quarterly)', 5000, '2026-01-08', '2027-01-08', 'Active', 'Paid', false, now(), now()),
  ('s39', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '28', 'MIS Reporting', 4000, '2026-03-17', '2027-03-17', 'Active', 'Paid', false, now(), now()),
  ('s40', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '26', 'ITR Filing (Business)', 5000, '2025-09-17', '2026-09-17', 'Active', 'Paid', true, now(), now()),
  ('s41', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '36', 'ITR Filing (Individual)', 1500, '2025-08-13', '2026-08-13', 'Active', 'Paid', false, now(), now()),
  ('s42', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '20', 'ITR Filing (Individual)', 1500, '2026-04-24', '2027-04-24', 'Active', 'Paid', true, now(), now()),
  ('s43', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '49', 'GST Filing (Quarterly)', 5000, '2026-01-18', '2027-01-18', 'Active', 'Pending', true, now(), now()),
  ('s44', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'GST Filing (Monthly)', 2000, '2025-07-24', '2026-07-24', 'Expired', 'Paid', true, now(), now()),
  ('s45', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '8', 'TDS Return (Quarterly)', 3000, '2025-10-11', '2026-10-11', 'Active', 'Paid', false, now(), now()),
  ('s46', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '44', 'GST Filing (Monthly)', 2000, '2025-06-06', '2026-06-06', 'Active', 'Paid', false, now(), now()),
  ('s47', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'MIS Reporting', 4000, '2025-11-10', '2026-11-10', 'Active', 'Paid', false, now(), now()),
  ('s48', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '49', 'GST Reconciliation', 3500, '2026-02-08', '2027-02-08', 'Active', 'Paid', false, now(), now()),
  ('s49', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '46', 'GST Reconciliation', 3500, '2025-06-25', '2026-06-25', 'Active', 'Paid', true, now(), now()),
  ('s50', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'Notice Reply Drafting', 2000, '2025-06-20', '2026-06-20', 'Expired', 'Paid', true, now(), now());
