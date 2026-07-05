-- 014_reset_document_chase_log.sql
-- Drop old document_chase_log table and recreate with data from Google Sheets export
-- UUID rows (from app usage) have NULL client_ref_id - FK is nullable

DROP TABLE IF EXISTS document_chase_log CASCADE;

CREATE TABLE document_chase_log (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  doc_type TEXT,
  status TEXT DEFAULT 'pending',
  requested_date TIMESTAMPTZ,
  last_follow_up DATE,
  period TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_doc_chase_log_client ON document_chase_log(client_id);
CREATE INDEX idx_doc_chase_log_status ON document_chase_log(status);

ALTER TABLE document_chase_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_document_chase_log" ON document_chase_log
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_document_chase_log" ON document_chase_log
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_document_chase_log" ON document_chase_log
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

ALTER TABLE document_chase_log REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE document_chase_log;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_doc_chase_log BEFORE UPDATE ON document_chase_log FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO document_chase_log
  (id, owner_id, client_id, doc_type, status, requested_date, last_follow_up, period, notes, created_at, updated_at)
VALUES
  ('d1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '7', 'FSSAI License', 'Received', '2026-05-21', '2026-05-27', 'Jun 2026', NULL, now(), now()),
  ('d2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '30', 'Property Tax Receipt', 'Requested', '2026-05-27', '2026-06-02', 'Apr 2026', 'Urgent', now(), now()),
  ('d3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'Bank Statement', 'Requested', '2026-05-25', '2026-05-28', 'Q1 FY26-27', 'Followed up twice', now(), now()),
  ('d4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '14', 'Foreign Inward Remittance', 'Requested', '2026-05-23', '2026-05-27', 'Q1 FY26-27', NULL, now(), now()),
  ('d5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '39', 'Debtors Ledger', 'Requested', '2026-06-02', '2026-06-07', 'FY 25-26', 'Client acknowledged', now(), now()),
  ('d6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '12', 'Salary Register', 'Requested', '2026-05-25', '2026-05-26', 'May 2026', 'Urgent', now(), now()),
  ('d7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'Inventory Ledger', 'Received', '2026-05-26', '2026-05-29', 'Jun 2026', NULL, now(), now()),
  ('d8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '29', 'Credit Card Stmt', 'Received', '2026-05-20', '2026-05-27', 'Jun 2026', NULL, now(), now()),
  ('d9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '40', 'Toll Receipts', 'Requested', '2026-05-21', '2026-05-23', 'Apr 2026', 'Urgent', now(), now()),
  ('d10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '20', 'Bank Statement', 'Received', '2026-06-05', '2026-06-10', 'May 2026', NULL, now(), now()),
  ('d11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '21', 'GSTR-2A JSON', 'Requested', '2026-06-04', '2026-06-07', 'May 2026', 'Urgent', now(), now()),
  ('d12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '43', 'Stock Summary', 'Received', '2026-06-07', '2026-06-09', 'Jun 2026', 'Followed up twice', now(), now()),
  ('d13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Bank Statement', 'Requested', '2026-05-30', '2026-06-06', 'Q1 FY26-27', 'Partial received', now(), now()),
  ('d14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '12', 'Electricity Bill', 'Requested', '2026-05-22', '2026-05-28', 'May 2026', 'Client acknowledged', now(), now()),
  ('d15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Purchase Invoices', 'Missing', '2026-06-06', '2026-06-08', 'Jun 2026', NULL, now(), now()),
  ('d16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '45', 'Cash Book', 'Requested', '2026-05-25', '2026-05-31', 'FY 25-26', 'Urgent', now(), now()),
  ('d17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '48', 'Purchase Invoices', 'Missing', '2026-05-25', '2026-05-31', 'Jun 2026', 'Client acknowledged', now(), now()),
  ('d18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Shipping Bills', 'Missing', '2026-05-24', '2026-05-26', 'Q1 FY26-27', 'Client acknowledged', now(), now()),
  ('d19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '36', 'Salary Register', 'Received', '2026-06-05', '2026-06-08', 'May 2026', 'Urgent', now(), now()),
  ('d20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '38', 'Property Tax Receipt', 'Requested', '2026-05-28', '2026-06-01', 'FY 25-26', NULL, now(), now()),
  ('d21', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '35', 'Electricity Bill', 'Received', '2026-05-29', '2026-06-03', 'Apr 2026', 'Followed up twice', now(), now()),
  ('d22', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'Stock Summary', 'Received', '2026-06-09', '2026-06-15', 'FY 25-26', 'Partial received', now(), now()),
  ('d23', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '27', 'Salary Register', 'Received', '2026-05-29', '2026-05-31', 'FY 25-26', 'Urgent', now(), now()),
  ('d24', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '47', 'Stock Summary', 'Requested', '2026-06-05', '2026-06-12', 'May 2026', NULL, now(), now()),
  ('d25', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '50', 'Cash Book', 'Received', '2026-05-21', '2026-05-22', 'Q1 FY26-27', 'Followed up twice', now(), now()),
  ('d26', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '37', 'Toll Receipts', 'Missing', '2026-06-04', '2026-06-06', 'Apr 2026', 'Partial received', now(), now()),
  ('d27', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '32', 'Fixed Asset Register', 'Requested', '2026-05-27', '2026-06-01', 'FY 25-26', 'Client acknowledged', now(), now()),
  ('d28', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '36', 'Fuel Bills', 'Missing', '2026-06-03', '2026-06-05', 'FY 25-26', 'Client acknowledged', now(), now()),
  ('d29', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '10', 'Salary Register', 'Missing', '2026-06-02', '2026-06-09', 'Jun 2026', 'Followed up twice', now(), now()),
  ('d30', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '17', 'Sales Invoices', 'Received', '2026-05-30', '2026-06-04', 'Q1 FY26-27', 'Followed up twice', now(), now()),
  ('d31', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '46', 'Sub-contractor Bills', 'Missing', '2026-05-21', '2026-05-23', 'Jun 2026', 'Urgent', now(), now()),
  ('d32', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '18', 'Sales Invoices', 'Received', '2026-05-21', '2026-05-28', 'FY 25-26', 'Client acknowledged', now(), now()),
  ('d33', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '25', 'Import BOE', 'Requested', '2026-06-06', '2026-06-11', 'Q1 FY26-27', 'Urgent', now(), now()),
  ('d34', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Cash Book', 'Missing', '2026-06-09', '2026-06-14', 'Jun 2026', 'Client acknowledged', now(), now()),
  ('d35', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '41', 'Cash Book', 'Requested', '2026-06-06', '2026-06-07', 'Q1 FY26-27', 'Followed up twice', now(), now()),
  ('d36', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '12', 'Toll Receipts', 'Missing', '2026-05-30', '2026-06-03', 'May 2026', 'Client acknowledged', now(), now()),
  ('d37', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '46', 'Electricity Bill', 'Received', '2026-06-05', '2026-06-11', 'May 2026', NULL, now(), now()),
  ('d38', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '20', 'Foreign Inward Remittance', 'Requested', '2026-06-05', '2026-06-09', 'FY 25-26', 'Urgent', now(), now()),
  ('d39', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '48', 'Sub-contractor Bills', 'Requested', '2026-06-03', '2026-06-04', 'FY 25-26', 'Client acknowledged', now(), now()),
  ('d40', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '9', 'Form 16', 'Missing', '2026-05-24', '2026-05-27', 'Q1 FY26-27', 'Urgent', now(), now()),
  ('d41', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'Insurance Policy', 'Received', '2026-05-27', '2026-06-02', 'Apr 2026', 'Urgent', now(), now()),
  ('d42', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '36', 'Import BOE', 'Requested', '2026-05-29', '2026-06-01', 'May 2026', 'Urgent', now(), now()),
  ('d43', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '41', 'Sales Invoices', 'Missing', '2026-06-08', '2026-06-10', 'Apr 2026', 'Partial received', now(), now()),
  ('d44', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '41', 'Insurance Policy', 'Received', '2026-05-28', '2026-06-04', 'Jun 2026', NULL, now(), now()),
  ('d45', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '40', 'Sub-contractor Bills', 'Missing', '2026-05-21', '2026-05-22', 'FY 25-26', NULL, now(), now()),
  ('d46', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'Courier Receipts', 'Received', '2026-06-01', '2026-06-08', 'Q1 FY26-27', 'Followed up twice', now(), now()),
  ('d47', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '45', 'Export Invoices', 'Missing', '2026-06-03', '2026-06-07', 'May 2026', 'Partial received', now(), now()),
  ('d48', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '9', 'Import BOE', 'Requested', '2026-06-03', '2026-06-09', 'May 2026', NULL, now(), now()),
  ('d49', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '35', 'Sub-contractor Bills', 'Received', '2026-05-30', '2026-06-06', 'Q1 FY26-27', 'Partial received', now(), now()),
  ('d50', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'Sub-contractor Bills', 'Missing', '2026-05-23', '2026-05-29', 'Jun 2026', 'Client acknowledged', now(), now()),
  ('ae2b145b-fdc3-412b-9e44-3163b09f3e79', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'bank statments', NULL, '2026-06-25', NULL, 'Current Month', 'hi', now(), now()),
  ('0d0e30d3-b65c-4f80-b564-e03689440248', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'bank statments', NULL, '2026-06-25', NULL, 'Current Month', 'hi', now(), now()),
  ('827a264d-963c-47fa-909e-76ebefda34b7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'bank statments', NULL, '2026-06-25', NULL, 'Current Month', 'bye', now(), now()),
  ('eeadd843-c0a2-43be-82e1-92518a123b26', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, NULL, NULL, 'Current Month', 'byr bye', now(), now()),
  ('6be4d711-0b64-485b-9d90-7ecdb75bfd67', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, NULL, NULL, 'Previous Month', 'good', now(), now()),
  ('6fae7c31-043d-4df5-bcb2-8e3f7a6049df', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, NULL, NULL, 'Current Month', 'good', now(), now()),
  ('da514829-dfbd-4209-8ca9-a99eb219c474', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, '2026-06-27T09:56:18.521Z', NULL, 'Current Month', 'hi', now(), now()),
  ('33ee51f0-4762-450c-8d20-fc315cd0cdb7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, '2026-06-27T09:57:03.983Z', NULL, 'Current Month', 'hi', now(), now()),
  ('a7b4eb8b-f04b-49fe-bfaf-d3ac6d85c19b', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'bank statments', NULL, '2026-06-27T10:08:10.762Z', NULL, 'Current Month', 'hi', now(), now()),
  ('53242cd8-3571-4e9e-b56b-f68bcd7582fc', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, '2026-06-27T10:15:28.972Z', NULL, 'Current Month', 'hi', now(), now()),
  ('69f000f3-c759-40e9-931f-5651e7194333', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'invoices', NULL, '2026-06-27T10:16:31.210Z', NULL, 'Previous Month', 'bye', now(), now()),
  ('07f75588-a5bd-4108-b9ef-f6b56dd2b709', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'invoices', NULL, '2026-06-27T10:30:37.874Z', NULL, 'Current Month', 'hi', now(), now()),
  ('85e1458a-ae03-46a7-8e46-054c28d8867a', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'bank statments', NULL, '2026-06-30T20:34:14.173Z', NULL, 'Current Month', 'hi', now(), now()),
  ('70399afb-8b48-4cec-818f-5baf2c92e2c8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'bank statments', NULL, '2026-06-30T20:34:37.475Z', NULL, 'Previous Month', 'hi', now(), now()),
  ('f7d932f7-d4b3-449a-9bcd-8198c5fff564', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'bank statments', NULL, '2026-06-30T20:42:18.025Z', NULL, 'Current Month', 'hi', now(), now()),
  ('924f51b2-21fd-47d3-8b96-4df437be89fc', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'bank statments', NULL, '2026-07-01T04:23:55.397Z', NULL, 'Previous Month', 'hi', now(), now()),
  ('e5eabc37-2292-440c-8652-f6f08c89ecdb', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'bank statments', NULL, '2026-07-01T04:24:53.773Z', NULL, 'Current Month', 'hi', now(), now()),
  ('c0242237-84ce-481f-912d-18e7178570fc', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'invoices', NULL, '2026-07-01T21:20:22.833Z', NULL, 'Current Month', 'hi', now(), now()),
  ('5ee681cf-7f49-466b-975d-67cc8f085485', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'invoce', NULL, '2026-07-02T09:34:48.294Z', NULL, 'Current Month', 'hi', now(), now());
