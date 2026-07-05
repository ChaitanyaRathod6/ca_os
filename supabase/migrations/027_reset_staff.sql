-- 027_reset_staff.sql
-- Drop old staff table and recreate with data from Google Sheets (staff_users block)
-- Dedup: keep both parth@gmail.com rows (manager + staff roles)
-- App expects: email, role, permissions, added_at, updated_at

DROP TABLE IF EXISTS staff CASCADE;

CREATE TABLE staff (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  permissions TEXT NOT NULL,
  added_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_record_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_staff_email ON staff(email);

ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_staff" ON staff
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_staff" ON staff
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_staff" ON staff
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

ALTER TABLE staff REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE staff;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_staff BEFORE UPDATE ON staff FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO staff
  (id, owner_id, email, role, permissions, added_at, updated_at, created_at, updated_record_at)
VALUES
  ('st1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'priya.sharma@capractice.com', 'staff', 'notices,documents', '2026-01-10', '2026-06-28', now(), now()),
  ('st2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'amit.verma@capractice.com', 'staff', 'compliance,filing', '2026-01-12', '2026-05-20', now(), now()),
  ('st3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'neha.gupta@capractice.com', 'manager', 'all', '2026-01-05', '2026-06-15', now(), now()),
  ('st4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'rahul.jain@capractice.com', 'staff', 'invoices,gst', '2026-02-01', '2026-06-25', now(), now()),
  ('st5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'sneha.patel@capractice.com', 'manager', 'notices,documents,compliance', '2026-01-08', '2026-06-20', now(), now()),
  ('st6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'vikram.singh@capractice.com', 'staff', 'documents,filing', '2026-02-14', '2026-04-30', now(), now()),
  ('st7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'pooja.agarwal@capractice.com', 'staff', 'notices,gst', '2026-03-01', '2026-06-10', now(), now()),
  ('st8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'ankit.mishra@capractice.com', 'staff', 'compliance,audit', '2026-01-20', '2026-05-15', now(), now()),
  ('st9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'deepa.reddy@capractice.com', 'manager', 'all', '2026-01-03', '2026-06-22', now(), now()),
  ('st10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'rohit.kumar@capractice.com', 'staff', 'invoices,documents', '2026-02-05', '2026-06-18', now(), now()),
  ('st11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'kavita.joshi@capractice.com', 'staff', 'notices,filing', '2026-03-10', '2026-06-12', now(), now()),
  ('st12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'sunil.nair@capractice.com', 'staff', 'gst,compliance', '2026-01-15', '2026-04-25', now(), now()),
  ('st13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'meena.iyer@capractice.com', 'manager', 'notices,documents,audit', '2026-01-07', '2026-06-05', now(), now()),
  ('st14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'arjun.desai@capractice.com', 'staff', 'filing,invoices', '2026-02-20', '2026-06-01', now(), now()),
  ('st15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'lakshmi.krishnan@capractice.com', 'staff', 'documents,compliance', '2026-03-05', '2026-05-30', now(), now()),
  ('st16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'gaurav.bhatt@capractice.com', 'staff', 'notices,gst,audit', '2026-01-25', '2026-06-14', now(), now()),
  ('st17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'ritu.saxena@capractice.com', 'staff', 'compliance,filing', '2026-02-08', '2026-05-22', now(), now()),
  ('st18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'manoj.thakur@capractice.com', 'staff', 'invoices,documents', '2026-03-12', '2026-06-08', now(), now()),
  ('st19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'divya.chopra@capractice.com', 'manager', 'all', '2026-01-02', '2026-06-25', now(), now()),
  ('st20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'rajesh.pillai@capractice.com', 'staff', 'gst,notices', '2026-02-18', '2026-05-18', now(), now()),
  ('st21', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'asha.menon@capractice.com', 'staff', 'documents,filing', '2026-01-30', '2026-04-28', now(), now()),
  ('st22', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'nikhil.sethi@capractice.com', 'staff', 'compliance,audit', '2026-03-15', '2026-06-20', now(), now()),
  ('st23', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'swati.kulkarni@capractice.com', 'manager', 'notices,documents,invoices', '2026-01-06', '2026-06-10', now(), now()),
  ('st24', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'vijay.rao@capractice.com', 'staff', 'filing,gst', '2026-02-10', '2026-05-12', now(), now()),
  ('st25', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'sonal.mehta@capractice.com', 'staff', 'documents,notices', '2026-03-20', '2026-06-03', now(), now()),
  ('st26', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'alok.pandey@capractice.com', 'staff', 'compliance,invoices', '2026-01-18', '2026-05-28', now(), now()),
  ('st27', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'bhavna.shah@capractice.com', 'manager', 'all', '2026-01-04', '2026-06-18', now(), now()),
  ('st28', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'rakesh.bansal@capractice.com', 'staff', 'gst,audit', '2026-02-22', '2026-06-15', now(), now()),
  ('st29', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'jyoti.singhal@capractice.com', 'staff', 'notices,documents', '2026-03-08', '2026-05-25', now(), now()),
  ('st30', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'tarun.malhotra@capractice.com', 'staff', 'filing,compliance', '2026-01-22', '2026-04-20', now(), now()),
  ('st31', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'seema.chauhan@capractice.com', 'staff', 'invoices,gst', '2026-02-16', '2026-06-12', now(), now()),
  ('st32', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'vivek.tiwari@capractice.com', 'manager', 'notices,documents,compliance', '2026-01-09', '2026-06-22', now(), now()),
  ('st33', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'anita.rathore@capractice.com', 'staff', 'documents,audit', '2026-03-02', '2026-05-14', now(), now()),
  ('st34', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'sanjay.gupta@capractice.com', 'staff', 'compliance,filing', '2026-01-28', '2026-06-08', now(), now()),
  ('st35', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'kiran.nagpal@capractice.com', 'staff', 'gst,notices', '2026-02-25', '2026-05-20', now(), now()),
  ('st36', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'abhishek.tyagi@capractice.com', 'staff', 'invoices,documents', '2026-03-18', '2026-06-05', now(), now()),
  ('st37', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'rashmi.goyal@capractice.com', 'manager', 'all', '2026-01-01', '2026-06-28', now(), now()),
  ('st38', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'dinesh.shetty@capractice.com', 'staff', 'filing,gst,audit', '2026-02-03', '2026-05-10', now(), now()),
  ('st39', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'pallavi.kadam@capractice.com', 'staff', 'notices,compliance', '2026-03-14', '2026-06-16', now(), now()),
  ('st40', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'harish.rawat@capractice.com', 'staff', 'documents,gst', '2026-01-16', '2026-04-22', now(), now()),
  ('st41', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'neeraj.dubey@capractice.com', 'staff', 'compliance,invoices', '2026-02-12', '2026-06-02', now(), now()),
  ('st42', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'suman.rana@capractice.com', 'manager', 'notices,documents,filing', '2026-01-11', '2026-06-14', now(), now()),
  ('st43', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'pankaj.srivastava@capractice.com', 'staff', 'gst,audit', '2026-03-22', '2026-05-26', now(), now()),
  ('st44', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'monica.kapoor@capractice.com', 'staff', 'documents,notices', '2026-01-24', '2026-06-18', now(), now()),
  ('st45', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'lalit.joshi@capractice.com', 'staff', 'filing,compliance', '2026-02-19', '2026-05-08', now(), now()),
  ('st46', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'shilpa.aggarwal@capractice.com', 'manager', 'all', '2026-01-08', '2026-06-20', now(), now()),
  ('st47', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'naveen.kulkarni@capractice.com', 'staff', 'invoices,gst,documents', '2026-02-28', '2026-06-10', now(), now()),
  ('st48', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'priyanka.yadav@capractice.com', 'staff', 'notices,audit', '2026-03-25', '2026-05-16', now(), now()),
  ('st49', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'dev.sharma@capractice.com', 'staff', 'compliance,filing', '2026-01-19', '2026-06-24', now(), now()),
  ('st50', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'madhu.sudan@capractice.com', 'staff', 'documents,gst', '2026-02-07', '2026-06-06', now(), now()),
  ('st51', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'raj@gmail.com', 'staff', 'notices,aduit', '2026-06-30T15:14:41.524Z', '2026-06-30T15:14:41.524Z', now(), now()),
  ('st52', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'parth@gmail.com', 'manager', 'all', '2026-06-30T15:26:02.068Z', '2026-06-30T15:26:02.068Z', now(), now()),
  ('st53', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'parth@gmail.com', 'staff', 'all', '2026-06-30T15:30:15.893Z', '2026-06-30T15:30:15.893Z', now(), now()),
  ('st54', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'shobhit@gmail.com', 'staff', 'all', '2026-07-02T04:51:10.194Z', '2026-07-02T04:51:10.194Z', now(), now()),
  ('st55', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'tejas@gmail.com', 'manager', 'all', '2026-07-02T11:35:57.002Z', '2026-07-02T11:35:57.002Z', now(), now());
