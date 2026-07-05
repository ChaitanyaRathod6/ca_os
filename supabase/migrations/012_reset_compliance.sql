-- 012_reset_compliance.sql
-- Drop old compliance_items table and recreate with corrected column names matching app expectations
-- Data from Google Sheets export, mapped to Supabase schema

DROP TABLE IF EXISTS compliance_items CASCADE;

CREATE TABLE compliance_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  due_date DATE NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending',
  filed_date DATE,
  frequency TEXT,
  authority TEXT,
  section TEXT,
  assigned_to TEXT,
  source_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_compliance_client ON compliance_items(client_id);
CREATE INDEX idx_compliance_due ON compliance_items(due_date);
CREATE INDEX idx_compliance_status ON compliance_items(status);

ALTER TABLE compliance_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_compliance" ON compliance_items
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_compliance" ON compliance_items
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_compliance" ON compliance_items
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

ALTER TABLE compliance_items REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE compliance_items;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_compliance BEFORE UPDATE ON compliance_items FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO clients (id, owner_id, firm_name, gstin, pan, contact_name, phone, email, address, services, status, next_deadline, open_notices, tally_status, assigned_to, turnover_display, turnover_cr)
VALUES
  ('s5je6x8an', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rohit', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO compliance_items
  (id, owner_id, client_id, name, due_date, description, status, filed_date, frequency, authority, section, assigned_to, source_id, created_at, updated_at)
VALUES
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '49', 'ROC DIR-3 KYC', '2026-10-20', 'Challans verifying.', 'filed', NULL, NULL, NULL, NULL, 'Neha', 'c1', '2026-05-07', '2026-05-09'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '44', 'PT Returns', '2026-07-26', 'Pending director KYC.', 'pending', NULL, NULL, NULL, NULL, 'Priya', 'c2', '2026-05-18', '2026-06-12'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '45', 'LUT Renewal', '2026-10-29', 'GSTR-2B reconciliation pending.', 'filed', NULL, NULL, NULL, NULL, 'Vikram', 'c3', '2026-05-20', '2026-06-08'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '21', 'GSTR-3B', '2026-09-27', 'Client unresponsive.', 'pending', NULL, NULL, NULL, NULL, 'Vikram', 'c4', '2026-05-04', '2026-06-03'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '5', 'ROC AOC-4', '2026-09-10', 'Reconciliation of input credit needed.', 'pending', NULL, NULL, NULL, NULL, 'Priya', 'c5', '2026-04-16', '2026-06-16'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '8', 'ITR-3', '2026-10-11', 'Annual reconciliation.', 'overdue', NULL, NULL, NULL, NULL, 'Anjali', 'c6', '2026-04-10', '2026-06-02'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '15', 'LUT Renewal', '2026-05-07', 'Reconciliation of input credit needed.', 'filed', NULL, NULL, NULL, NULL, 'Amit', 'c7', '2026-04-11', '2026-05-24'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '29', 'TDS (Form 24Q)', '2026-10-10', 'Tax audit pending.', 'filed', NULL, NULL, NULL, NULL, 'Vikram', 'c8', '2026-04-12', '2026-05-29'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '39', 'GSTR-9', '2026-09-14', 'Partnership deed required.', 'pending', NULL, NULL, NULL, NULL, 'Amit', 'c9', '2026-04-01', '2026-06-07'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '19', 'ITR-5', '2026-09-05', 'Ready for filing.', 'pending', NULL, NULL, NULL, NULL, 'Vikram', 'c10', '2026-04-04', '2026-06-03'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '33', 'ROC DIR-3 KYC', '2026-11-11', 'Reconciliation of input credit needed.', 'pending', NULL, NULL, NULL, NULL, 'Anjali', 'c11', '2026-04-09', '2026-06-02'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '40', 'LUT Renewal', '2026-08-20', 'GSTR-2B reconciliation pending.', 'pending', NULL, NULL, NULL, NULL, 'Rahul', 'c12', '2026-04-12', '2026-05-05'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '6', 'ITR-6', '2026-07-09', 'Not started.', 'pending', NULL, NULL, NULL, NULL, 'Rahul', 'c13', '2026-04-27', '2026-06-17'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '8', 'TDS (Form 24Q)', '2026-07-21', 'Awaiting bank statement.', 'pending', NULL, NULL, NULL, NULL, 'Neha', 'c14', '2026-05-28', '2026-06-13'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '15', 'PT Returns', '2026-07-15', 'Filed successfully. ARN acknowledged.', 'filed', NULL, NULL, NULL, NULL, 'Amit', 'c15', '2026-06-13', '2026-05-31'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'ROC MGT-7', '2026-09-14', 'Challans verifying.', 'filed', NULL, NULL, NULL, NULL, 'Neha', 'c16', '2026-05-01', '2026-06-17'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '30', 'TDS (Form 26Q)', '2026-08-19', 'Books not finalized.', 'pending', NULL, NULL, NULL, NULL, 'Rahul', 'c17', '2026-05-29', '2026-06-03'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '28', 'TDS (Form 26Q)', '2026-12-17', 'Client uploading data to shared drive.', 'pending', NULL, NULL, NULL, NULL, 'Priya', 'c18', '2026-04-15', '2026-05-03'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '42', 'ROC MGT-7', '2026-07-19', 'Filed successfully. ARN acknowledged.', 'pending', NULL, NULL, NULL, NULL, 'Neha', 'c19', '2026-05-30', '2026-05-02'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '36', 'TDS (Form 27Q)', '2026-12-06', 'B2B invoices missing GSTIN.', 'filed', NULL, NULL, NULL, NULL, 'Neha', 'c20', '2026-06-13', '2026-06-14'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '41', 'ITR-7', '2026-09-08', 'Annual reconciliation.', 'pending', NULL, NULL, NULL, NULL, 'Amit', 'c21', '2026-04-14', '2026-05-29'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'ITR-4', '2026-08-17', 'Salary TDS filed.', 'pending', NULL, NULL, NULL, NULL, 'Anjali', 'c22', '2026-05-11', '2026-06-06'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '47', 'GSTR-3B', '2026-12-24', 'Waiting for sales register from client.', 'filed', NULL, NULL, NULL, NULL, 'Amit', 'c23', '2026-04-29', '2026-06-17'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'ITR-6', '2026-10-12', 'Salary TDS filed.', 'pending', NULL, NULL, NULL, NULL, 'Amit', 'c24', '2026-05-21', '2026-05-27'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '45', 'ROC MGT-7', '2026-07-07', 'ITC mismatch identified.', 'pending', NULL, NULL, NULL, NULL, 'Vikram', 'c25', '2026-06-12', '2026-06-19'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '9', 'LUT Renewal', '2026-08-20', 'GSTR-2B reconciliation pending.', 'filed', NULL, NULL, NULL, NULL, 'Amit', 'c26', '2026-05-07', '2026-05-19'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '45', 'ROC MGT-7', '2026-10-18', 'ITC mismatch identified.', 'pending', NULL, NULL, NULL, NULL, 'Anjali', 'c27', '2026-04-20', '2026-05-15'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '7', 'GSTR-3B', '2026-11-24', 'Partnership deed required.', 'pending', NULL, NULL, NULL, NULL, 'Priya', 'c28', '2026-04-18', '2026-05-20'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'GSTR-3B', '2026-12-04', 'Salary TDS filed.', 'pending', NULL, NULL, NULL, NULL, 'Vikram', 'c29', '2026-05-07', '2026-05-07'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '23', 'ITR-5', '2026-10-20', 'Challans verifying.', 'pending', NULL, NULL, NULL, NULL, 'Priya', 'c30', '2026-05-28', '2026-05-19'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '21', 'ITR-7', '2026-08-27', 'ITC mismatch identified.', 'pending', NULL, NULL, NULL, NULL, 'Vikram', 'c31', '2026-05-17', '2026-05-22'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '41', 'ROC DPT-3', '2026-11-25', 'Filed successfully. ARN acknowledged.', 'pending', NULL, NULL, NULL, NULL, 'Amit', 'c32', '2026-05-04', '2026-06-13'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '17', 'TDS (Form 26Q)', '2026-07-06', 'Awaiting bank statement.', 'pending', NULL, NULL, NULL, NULL, 'Vikram', 'c33', '2026-05-29', '2026-05-06'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '9', 'ROC AOC-4', '2026-11-26', 'B2B invoices missing GSTIN.', 'filed', NULL, NULL, NULL, NULL, 'Priya', 'c34', '2026-06-05', '2026-05-22'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '18', 'TDS (Form 24Q)', '2026-09-16', 'Salary TDS filed.', 'filed', NULL, NULL, NULL, NULL, 'Anjali', 'c35', '2026-05-19', '2026-06-17'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '22', 'ITR-6', '2026-11-12', 'Ready for filing.', 'pending', NULL, NULL, NULL, NULL, 'Amit', 'c36', '2026-04-21', '2026-06-11'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'ITR-3', '2026-10-25', 'Client uploading data to shared drive.', 'filed', NULL, NULL, NULL, NULL, 'Vikram', 'c37', '2026-05-07', '2026-06-16'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '37', 'TDS (Form 27Q)', '2026-11-12', 'Waiting for sales register from client.', 'pending', NULL, NULL, NULL, NULL, 'Vikram', 'c38', '2026-06-08', '2026-06-14'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '35', 'TDS (Form 26Q)', '2026-10-16', 'Waiting for sales register from client.', 'pending', NULL, NULL, NULL, NULL, 'Neha', 'c39', '2026-05-15', '2026-05-28'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'ITR-5', '2026-11-09', 'Data collection in progress.', 'pending', NULL, NULL, NULL, NULL, 'Rahul', 'c40', '2026-05-10', '2026-05-16'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '9', 'GSTR-9C', '2026-11-03', 'B2B invoices missing GSTIN.', 'pending', NULL, NULL, NULL, NULL, 'Priya', 'c41', '2026-04-09', '2026-06-09'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '33', 'GSTR-9C', '2026-08-24', 'Filed successfully. ARN acknowledged.', 'filed', NULL, NULL, NULL, NULL, 'Vikram', 'c42', '2026-04-15', '2026-05-31'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '37', 'ITR-6', '2026-09-02', 'ITC mismatch identified.', 'filed', NULL, NULL, NULL, NULL, 'Anjali', 'c43', '2026-04-23', '2026-06-17'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '29', 'TDS (Form 26Q)', '2026-10-16', 'Tax audit pending.', 'pending', NULL, NULL, NULL, NULL, 'Neha', 'c44', '2026-04-15', '2026-05-29'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '25', 'TDS (Form 27Q)', '2026-11-24', 'Salary TDS filed.', 'pending', NULL, NULL, NULL, NULL, 'Amit', 'c45', '2026-04-18', '2026-06-19'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'ROC DPT-3', '2026-09-08', 'Waiting for sales register from client.', 'filed', NULL, NULL, NULL, NULL, 'Neha', 'c46', '2026-04-26', '2026-05-24'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '8', 'ITR-6', '2026-08-06', 'Waiting for sales register from client.', 'filed', NULL, NULL, NULL, NULL, 'Amit', 'c47', '2026-04-20', '2026-05-04'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '28', 'ITR-3', '2026-11-07', 'Salary TDS filed.', 'pending', NULL, NULL, NULL, NULL, 'Priya', 'c48', '2026-05-09', '2026-05-29'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'ROC DIR-3 KYC', '2026-06-14', 'Waiting for sales register from client.', 'filed', NULL, NULL, NULL, NULL, 'Neha', 'c49', '2026-04-15', '2026-06-08'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '43', 'PT Returns', '2026-12-20', 'ITC mismatch identified.', 'pending', NULL, NULL, NULL, NULL, 'Rahul', 'c50', '2026-04-23', '2026-05-31'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '44', 'GSTR-1', '2026-06-11', 'Waiting for sales register', 'pending', NULL, NULL, NULL, NULL, 'Rahul', 'c1', NULL, NULL),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '45', 'GSTR-3B', '2026-06-20', 'GSTR-2B reconciliation pending', 'urgent', NULL, NULL, NULL, NULL, 'Priya', 'c2', NULL, NULL),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '46', 'GSTR-1', '2026-06-11', 'Client uploading data', 'pending', NULL, NULL, NULL, NULL, 'Amit', 'c5', NULL, NULL),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '47', 'GSTR-1', '2026-06-11', 'B2B invoices missing GSTIN', 'upcoming', NULL, NULL, NULL, NULL, 'Neha', 'c10', NULL, NULL),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '48', 'GSTR-3B', '2026-06-20', 'ITC mismatch', 'pending', NULL, NULL, NULL, NULL, 'Amit', 'c13', NULL, NULL),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '22', 'GSTR-1', '2026-06-11', 'Client unresponsive', 'overdue', NULL, NULL, NULL, NULL, 'Rahul', 'c15', NULL, NULL),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '11', 'GSTR-3B', '2026-06-20', 'Ready for filing', 'pending', NULL, NULL, NULL, NULL, 'Priya', 'c16', NULL, NULL),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'GSTR-3B', '2026-06-20', 'Awaiting bank statement', 'pending', NULL, NULL, NULL, NULL, 'Priya', 'c20', NULL, NULL),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 's5je6x8an', 'Onboarding', '2026-06-29', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-06-26', '2026-06-26'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd2lcpgijd', 'Onboarding', '2026-06-29', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-06-26', '2026-06-26'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'qq5ulb2b1', 'Onboarding', '2026-07-03', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-06-30', '2026-06-30'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'ja69q0otn', 'Onboarding', '2026-07-03', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-06-30', '2026-06-30'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd2lcpgijd', 'Onboarding', '2026-07-03', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-06-30', '2026-06-30'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '9elpbuv5m', 'Onboarding', '2026-07-04', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-07-01', '2026-07-01'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'nrq230999', 'Onboarding', '2026-07-04', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-07-01', '2026-07-01'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'rf7hak7lo', 'Onboarding', '2026-07-04', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-07-01', '2026-07-01'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'wz98cleg4', 'Onboarding', '2026-07-04', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-07-01', '2026-07-01'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd2lcpgijd', 'Onboarding', '2026-07-05', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-07-02', '2026-07-02'),
  (gen_random_uuid(), 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '7eu21esyz', 'Onboarding', '2026-07-05', 'New client onboarding - welcome call and document collection', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '2026-07-02', '2026-07-02');
