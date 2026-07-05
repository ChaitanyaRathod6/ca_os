-- 013_reset_notices.sql
-- Drop old notices table and recreate with corrected column names matching app expectations
-- Data from Google Sheets export, mapped to Supabase schema

DROP TABLE IF EXISTS notices CASCADE;

CREATE TABLE notices (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  department TEXT NOT NULL,
  section TEXT,
  notice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  status TEXT DEFAULT 'pending',
  priority TEXT DEFAULT 'medium',
  description TEXT,
  assigned_to TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notices_client ON notices(client_id);
CREATE INDEX idx_notices_due ON notices(due_date);
CREATE INDEX idx_notices_status ON notices(status);

ALTER TABLE notices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_notices" ON notices
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_notices" ON notices
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_notices" ON notices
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

ALTER TABLE notices REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE notices;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_notices BEFORE UPDATE ON notices FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO notices
  (id, owner_id, client_id, department, section, notice_date, due_date, status, priority, description, assigned_to, created_at, updated_at)
VALUES
  ('n1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '43', 'Show Cause', 'Sec 200A', '2026-05-06', '2026-09-06', 'new', 'Medium', 'Concealment of income notice.', 'Priya', now(), now()),
  ('n2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'Search', 'Sec 70', '2026-04-08', '2026-06-04', 'new', 'High', 'Intimation under section 143(1). Demand raised due to mismatch in TDS credit.', 'Neha', now(), now()),
  ('n3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'Penalty', 'Sec 70', '2026-05-07', '2026-07-07', 'drafted', 'Medium', 'Scrutiny of returns for FY 23-24. Mismatch in ITC claimed in GSTR-3B vs GSTR-2A.', 'Rahul', now(), now()),
  ('n4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '33', 'Summons', 'Sec 144', '2026-06-11', '2026-08-04', 'drafted', 'High', 'Mismatch in GSTR-1 and GSTR-3B.', 'Anjali', now(), now()),
  ('n5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '17', 'Demand', 'Sec 73', '2026-04-20', '2026-07-24', 'in_review', 'High', 'Adjustment of refund against outstanding demand.', 'Vikram', now(), now()),
  ('n6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '18', 'Demand', 'Sec 271(1)(c)', '2026-06-03', '2026-08-14', 'in_review', 'Low', 'Scrutiny regarding agricultural income exemption.', 'Rahul', now(), now()),
  ('n7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '50', 'Defective Return', 'Sec 143(2)', '2026-05-19', '2026-08-29', 'in_review', 'Medium', 'Follow-up notice post search and seizure.', 'Amit', now(), now()),
  ('n8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '32', 'Show Cause', 'Sec 143(2)', '2026-04-27', '2026-09-12', 'in_review', 'Medium', 'Demand for assessment year 24-25.', 'Rahul', now(), now()),
  ('n9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'Penalty', 'Sec 132', '2026-06-06', '2026-07-28', 'new', 'Medium', 'Notice of demand for penalty under section 271F for late filing.', 'Amit', now(), now()),
  ('n10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '14', 'Search', 'Sec 143(1)', '2026-05-01', '2026-07-05', 'in_review', 'High', 'Audit report not filed along with return.', 'Vikram', now(), now()),
  ('n11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '35', 'Demand', 'Sec 73', '2026-06-13', '2026-09-04', 'new', 'Low', 'Best judgment assessment notice.', 'Neha', now(), now()),
  ('n12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '22', 'Demand', 'Sec 70', '2026-04-09', '2026-09-20', 'in_review', 'Medium', 'Intimation under section 143(1). Demand raised due to mismatch in TDS credit.', 'Amit', now(), now()),
  ('n13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '50', 'Intimation', 'Sec 144', '2026-04-11', '2026-09-09', 'new', 'Low', 'Concealment of income notice.', 'Rahul', now(), now()),
  ('n14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'Penalty', 'Sec 61', '2026-05-26', '2026-06-18', 'drafted', 'Medium', 'Scrutiny regarding agricultural income exemption.', 'Vikram', now(), now()),
  ('n15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '14', 'Defective Return', 'Sec 271F', '2026-05-03', '2026-07-20', 'new', 'High', 'Notice of demand for penalty under section 271F for late filing.', 'Neha', now(), now()),
  ('n16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'Intimation', 'Sec 122', '2026-04-11', '2026-07-10', 'drafted', 'Medium', 'Follow-up notice post search and seizure.', 'Vikram', now(), now()),
  ('n17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '28', 'Search', 'Sec 271F', '2026-05-28', '2026-07-06', 'in_review', 'Medium', 'Audit report not filed along with return.', 'Priya', now(), now()),
  ('n18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '33', 'Search', 'Sec 271(1)(c)', '2026-05-02', '2026-08-10', 'in_review', 'Medium', 'Reversal of ITC due to non-payment to vendor within 180 days.', 'Vikram', now(), now()),
  ('n19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '50', 'Penalty', 'Sec 74', '2026-05-10', '2026-08-18', 'in_review', 'Low', 'Scrutiny regarding agricultural income exemption.', 'Priya', now(), now()),
  ('n20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '33', 'Summons', 'Sec 139(9)', '2026-05-06', '2026-08-17', 'in_review', 'Low', 'Scrutiny regarding agricultural income exemption.', 'Vikram', now(), now()),
  ('n21', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '48', 'Search', 'Sec 271(1)(c)', '2026-05-31', '2026-09-16', 'new', 'Low', 'Intimation under section 143(1). Demand raised due to mismatch in TDS credit.', 'Amit', now(), now()),
  ('n22', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '48', 'Demand', 'Sec 122', '2026-04-06', '2026-08-24', 'new', 'Medium', 'Audit report not filed along with return.', 'Neha', now(), now()),
  ('n23', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '44', 'Show Cause', 'Sec 271F', '2026-04-09', '2026-06-23', 'new', 'Low', 'Intimation under section 143(1). Demand raised due to mismatch in TDS credit.', 'Priya', now(), now()),
  ('n24', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '48', 'Demand', 'Sec 143(1)', '2026-06-06', '2026-07-05', 'new', 'Low', 'Scrutiny regarding agricultural income exemption.', 'Rahul', now(), now()),
  ('n25', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '8', 'Show Cause', 'Sec 271(1)(c)', '2026-04-23', '2026-07-28', 'new', 'Low', 'Audit report not filed along with return.', 'Vikram', now(), now()),
  ('n26', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'Demand', 'Sec 139(9)', '2026-04-03', '2026-09-10', 'new', 'Low', 'Follow-up notice post search and seizure.', 'Priya', now(), now()),
  ('n27', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '6', 'Summons', 'Sec 271(1)(c)', '2026-04-22', '2026-07-23', 'in_review', 'Medium', 'Follow-up notice post search and seizure.', 'Amit', now(), now()),
  ('n28', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'Intimation', 'Sec 139(9)', '2026-05-08', '2026-07-28', 'new', 'High', 'Intimation under section 143(1). Demand raised due to mismatch in TDS credit.', 'Amit', now(), now()),
  ('n29', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '5', 'Scrutiny', 'Sec 143(2)', '2026-05-12', '2026-09-17', 'new', 'Low', 'Scrutiny regarding agricultural income exemption.', 'Priya', now(), now()),
  ('n30', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '33', 'Demand', 'Sec 271F', '2026-05-09', '2026-06-15', 'in_review', 'Medium', 'SCN for short payment of tax due to incorrect classification of services.', 'Amit', now(), now()),
  ('n31', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '41', 'Scrutiny', 'Sec 143(1)', '2026-05-14', '2026-06-10', 'new', 'High', 'Mismatch in GSTR-1 and GSTR-3B.', 'Anjali', now(), now()),
  ('n32', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '9', 'Scrutiny', 'Sec 271F', '2026-05-18', '2026-09-16', 'drafted', 'Medium', 'Arithmetical error correction.', 'Amit', now(), now()),
  ('n33', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'Assessment', 'Sec 271F', '2026-05-04', '2026-09-24', 'drafted', 'Low', 'Demand for assessment year 24-25.', 'Priya', now(), now()),
  ('n34', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '5', 'Show Cause', 'Sec 156', '2026-04-16', '2026-06-27', 'new', 'Low', 'Demand for assessment year 24-25.', 'Neha', now(), now()),
  ('n35', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '43', 'Intimation', 'Sec 73', '2026-06-10', '2026-09-13', 'new', 'High', 'Penalty for issuing invoice without supply.', 'Amit', now(), now()),
  ('n36', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '12', 'Penalty', 'Sec 271(1)(c)', '2026-04-23', '2026-08-22', 'drafted', 'Medium', 'Penalty for issuing invoice without supply.', 'Rahul', now(), now()),
  ('n37', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '13', 'Intimation', 'Sec 200A', '2026-04-11', '2026-06-29', 'new', 'Low', 'Notice of demand for penalty under section 271F for late filing.', 'Amit', now(), now()),
  ('n38', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '45', 'Demand', 'Sec 132', '2026-05-14', '2026-09-19', 'in_review', 'Medium', 'Intimation under section 143(1). Demand raised due to mismatch in TDS credit.', 'Priya', now(), now()),
  ('n39', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '18', 'Scrutiny', 'Sec 61', '2026-04-05', '2026-08-03', 'new', 'High', 'Notice for limited scrutiny regarding large cash deposits.', 'Rahul', now(), now()),
  ('n40', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '44', 'Defective Return', 'Sec 271F', '2026-04-07', '2026-08-13', 'new', 'High', 'Best judgment assessment notice.', 'Anjali', now(), now()),
  ('n41', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '21', 'Assessment', 'Sec 70', '2026-04-03', '2026-06-03', 'new', 'Low', 'Tax calculation mismatch.', 'Priya', now(), now()),
  ('n42', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '43', 'Summons', 'Sec 70', '2026-04-06', '2026-06-23', 'new', 'Medium', 'Best judgment assessment notice.', 'Rahul', now(), now()),
  ('n43', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '12', 'Scrutiny', 'Sec 143(2)', '2026-04-18', '2026-08-05', 'in_review', 'Low', 'Late filing fee for TDS return.', 'Priya', now(), now()),
  ('n44', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'Demand', 'Sec 156', '2026-04-18', '2026-09-19', 'in_review', 'High', 'Follow-up notice post search and seizure.', 'Neha', now(), now()),
  ('n45', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '10', 'Penalty', 'Sec 61', '2026-04-21', '2026-09-20', 'new', 'High', 'Summons to appear and produce evidence.', 'Anjali', now(), now()),
  ('n46', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '27', 'Scrutiny', 'Sec 139(9)', '2026-04-11', '2026-09-13', 'new', 'Low', 'SCN for fraud / suppression of facts.', 'Neha', now(), now()),
  ('n47', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '8', 'Assessment', 'Sec 73', '2026-06-06', '2026-09-14', 'new', 'Medium', 'Audit report not filed along with return.', 'Rahul', now(), now()),
  ('n48', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '30', 'Penalty', 'Sec 271(1)(c)', '2026-04-01', '2026-08-04', 'in_review', 'Low', 'Notice of demand for penalty under section 271F for late filing.', 'Neha', now(), now()),
  ('n49', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '50', 'Demand', 'Sec 271(1)(c)', '2026-06-03', '2026-07-29', 'in_review', 'Low', 'Tax calculation mismatch.', 'Vikram', now(), now()),
  ('n50', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '12', 'Intimation', 'Sec 156', '2026-06-01', '2026-07-23', 'new', 'High', 'Concealment of income notice.', 'Neha', now(), now());
