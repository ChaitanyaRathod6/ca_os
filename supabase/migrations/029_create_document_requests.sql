-- 029_create_document_requests.sql
-- Permanent document request tracking table
-- Previously document_chase_log (mig 014) held this data but was replaced by mig 024
-- This table has TEXT client_id to match clients.id (mig 010 TEXT PKs)

DROP TABLE IF EXISTS document_requests CASCADE;

CREATE TABLE document_requests (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  doc_type TEXT,
  status TEXT DEFAULT 'Requested',
  requested_date DATE,
  last_follow_up DATE,
  received_date DATE,
  period TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_doc_requests_client ON document_requests(client_id);
CREATE INDEX idx_doc_requests_status ON document_requests(status);

ALTER TABLE document_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_document_requests" ON document_requests
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_document_requests" ON document_requests
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_document_requests" ON document_requests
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

ALTER TABLE document_requests REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE document_requests;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_document_requests BEFORE UPDATE ON document_requests FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO document_requests
  (id, owner_id, client_id, doc_type, status, requested_date, last_follow_up, received_date, period, notes, created_at, updated_at)
VALUES
  ('d1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '7', 'FSSAI License', 'Received', '2026-05-21', '2026-05-27', '2026-06-10', 'Jun 2026', NULL, now(), now()),
  ('d2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '30', 'Property Tax Receipt', 'Requested', '2026-05-27', '2026-06-02', NULL, 'Apr 2026', 'Urgent', now(), now()),
  ('d3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'Bank Statement', 'Requested', '2026-05-25', '2026-05-28', NULL, 'Q1 FY26-27', 'Followed up twice', now(), now()),
  ('d4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '14', 'Foreign Inward Remittance', 'Requested', '2026-05-23', '2026-05-27', NULL, 'Q1 FY26-27', NULL, now(), now()),
  ('d5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '39', 'Debtors Ledger', 'Requested', '2026-06-02', '2026-06-07', NULL, 'FY 25-26', 'Client acknowledged', now(), now()),
  ('d6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '12', 'Salary Register', 'Requested', '2026-05-25', '2026-05-26', NULL, 'May 2026', 'Urgent', now(), now()),
  ('d7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'Inventory Ledger', 'Received', '2026-05-26', '2026-05-29', '2026-06-12', 'Jun 2026', NULL, now(), now()),
  ('d8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '29', 'Credit Card Stmt', 'Received', '2026-05-20', '2026-05-27', '2026-06-08', 'Jun 2026', NULL, now(), now()),
  ('d9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '40', 'Toll Receipts', 'Requested', '2026-05-21', '2026-05-23', NULL, 'Apr 2026', 'Urgent', now(), now()),
  ('d10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '20', 'Bank Statement', 'Received', '2026-06-05', '2026-06-10', '2026-06-25', 'May 2026', NULL, now(), now()),
  ('d11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '21', 'GSTR-2A JSON', 'Requested', '2026-06-04', '2026-06-07', NULL, 'May 2026', 'Urgent', now(), now()),
  ('d12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '43', 'Stock Summary', 'Received', '2026-06-07', '2026-06-09', '2026-06-20', 'Jun 2026', 'Followed up twice', now(), now()),
  ('d13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Bank Statement', 'Requested', '2026-05-30', '2026-06-06', NULL, 'Q1 FY26-27', 'Partial received', now(), now()),
  ('d14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '12', 'Electricity Bill', 'Requested', '2026-05-22', '2026-05-28', NULL, 'May 2026', 'Client acknowledged', now(), now()),
  ('d15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Purchase Invoices', 'Missing', '2026-06-06', '2026-06-08', NULL, 'Jun 2026', NULL, now(), now()),
  ('d16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '45', 'Cash Book', 'Requested', '2026-05-25', '2026-05-31', NULL, 'FY 25-26', 'Urgent', now(), now()),
  ('d17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '48', 'Purchase Invoices', 'Missing', '2026-05-25', '2026-05-31', NULL, 'Jun 2026', 'Client acknowledged', now(), now()),
  ('d18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Shipping Bills', 'Missing', '2026-05-24', '2026-05-26', NULL, 'Q1 FY26-27', 'Client acknowledged', now(), now()),
  ('d19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '36', 'Salary Register', 'Received', '2026-06-05', '2026-06-08', '2026-06-22', 'May 2026', 'Urgent', now(), now()),
  ('d20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '38', 'Property Tax Receipt', 'Requested', '2026-05-28', '2026-06-01', NULL, 'FY 25-26', NULL, now(), now());