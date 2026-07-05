-- 025_reset_gst_recon_details.sql
-- Drop old gst_recon_details table and recreate with data from Google Sheets export
-- App writes via addGstReconDetails(): id, run_id, vendor_name, vendor_gstin, invoice_no, invoice_date, taxable_value, tax_amount, books_amount, books_tax, match_status, difference, action_taken

DROP TABLE IF EXISTS gst_recon_details CASCADE;

CREATE TABLE gst_recon_details (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_id TEXT NOT NULL,
  vendor_name TEXT NOT NULL,
  vendor_gstin TEXT NOT NULL,
  invoice_no TEXT NOT NULL,
  invoice_date DATE NOT NULL,
  taxable_value INTEGER NOT NULL,
  tax_amount INTEGER NOT NULL,
  books_amount INTEGER NOT NULL,
  books_tax INTEGER NOT NULL,
  match_status TEXT NOT NULL,
  difference INTEGER DEFAULT 0,
  action_taken TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_gst_recon_details_run ON gst_recon_details(run_id);

ALTER TABLE gst_recon_details ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_gst_recon_details" ON gst_recon_details
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_gst_recon_details" ON gst_recon_details
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_gst_recon_details" ON gst_recon_details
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

ALTER TABLE gst_recon_details REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE gst_recon_details;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_gst_recon_details BEFORE UPDATE ON gst_recon_details FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO gst_recon_details
  (id, owner_id, run_id, vendor_name, vendor_gstin, invoice_no, invoice_date, taxable_value, tax_amount, books_amount, books_tax, match_status, difference, action_taken, created_at, updated_at)
VALUES
  ('grd1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1004', 'Tech Supplies Ltd', '16AABCL6533F1Z5', 'INV-2026-5211', '2026-05-25', 145436, 26178, 148780, 26780, 'missing_in_portal', 3344, 'pending review', now(), now()),
  ('grd2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1009', 'Prime Chemicals', '15AABCX4251F1Z5', 'INV-2026-1755', '2026-05-07', 295095, 53117, 293672, 52861, 'tax_mismatch', 1423, 'follow-up sent', now(), now()),
  ('grd3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1010', 'Royal Foods Ltd', '04AABCX4099F1Z5', 'INV-2026-8180', '2026-05-17', 172929, 31127, 175605, 31609, 'value_mismatch', 2676, 'pending review', now(), now()),
  ('grd4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1005', 'Digital Networks', '36AABCS3590F1Z5', 'INV-2026-5324', '2026-05-27', 137092, 24677, 137830, 24809, 'tax_mismatch', 738, 'follow-up sent', now(), now()),
  ('grd5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1005', 'Tech Supplies Ltd', '15AABCG2525F1Z5', 'INV-2026-1028', '2026-06-13', 362597, 65267, 366965, 66054, 'missing_in_books', 4368, 'pending review', now(), now()),
  ('grd6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1007', 'City Raw Materials', '35AABCF4774F1Z5', 'INV-2026-2455', '2026-06-05', 475215, 85539, 474701, 85446, 'mismatched', 514, 'follow-up sent', now(), now()),
  ('grd7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1003', 'Modern Electronics', '16AABCN1230F1Z5', 'INV-2026-5995', '2026-05-15', 244699, 44046, 247061, 44471, 'tax_mismatch', 2362, NULL, now(), now()),
  ('grd8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1007', 'Allied Services', '30AABCJ6013F1Z5', 'INV-2026-5760', '2026-05-31', 113104, 20359, 111825, 20129, 'value_mismatch', 1279, 'email sent to vendor', now(), now()),
  ('grd9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1005', 'Prime Chemicals', '16AABCO5696F1Z5', 'INV-2026-4082', '2026-05-11', 498256, 89686, 497307, 89515, 'tax_mismatch', 949, NULL, now(), now()),
  ('grd10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1002', 'Ocean Freight Co', '06AABCH6432F1Z5', 'INV-2026-8095', '2026-05-30', 201265, 36228, 205613, 37010, 'value_mismatch', 4348, 'pending review', now(), now()),
  ('grd11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1008', 'East West Traders', '06AABCB4766F1Z5', 'INV-2026-4347', '2026-05-18', 92172, 16591, 88805, 15985, 'value_mismatch', 3367, 'email sent to vendor', now(), now()),
  ('grd12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1002', 'East West Traders', '02AABCR7273F1Z5', 'INV-2026-2500', '2026-05-29', 121515, 21873, 125031, 22506, 'missing_in_books', 3516, NULL, now(), now()),
  ('grd13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1008', 'Green Energy Parts', '13AABCP2130F1Z5', 'INV-2026-9347', '2026-05-26', 94842, 17072, 96854, 17434, 'tax_mismatch', 2012, 'pending review', now(), now()),
  ('grd14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1001', 'Royal Foods Ltd', '25AABCN2829F1Z5', 'INV-2026-1412', '2026-05-13', 435731, 78432, 435450, 78381, 'missing_in_books', 281, 'follow-up sent', now(), now()),
  ('grd15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1006', 'Tech Supplies Ltd', '30AABCM5333F1Z5', 'INV-2026-1568', '2026-06-06', 377369, 67926, 376792, 67823, 'missing_in_portal', 577, 'pending review', now(), now()),
  ('grd16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1006', 'Alpha Constructions', '32AABCZ3111F1Z5', 'INV-2026-2405', '2026-05-04', 423287, 76192, 423568, 76242, 'matched', 0, NULL, now(), now()),
  ('grd17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1010', 'Tech Supplies Ltd', '29AABCD5207F1Z5', 'INV-2026-3075', '2026-06-01', 255880, 46058, 253097, 45557, 'matched', 0, NULL, now(), now()),
  ('grd18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1008', 'Alpha Constructions', '32AABCB7826F1Z5', 'INV-2026-9544', '2026-06-08', 418292, 75293, 420568, 75702, 'matched', 0, NULL, now(), now()),
  ('grd19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1007', 'Bharat Steel Corp', '36AABCR3606F1Z5', 'INV-2026-1189', '2026-06-07', 404705, 72847, 406470, 73165, 'matched', 0, NULL, now(), now()),
  ('grd20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1002', 'Royal Foods Ltd', '11AABCI7227F1Z5', 'INV-2026-2411', '2026-06-08', 73480, 13226, 68493, 12329, 'matched', 0, NULL, now(), now()),
  ('grd21', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1006', 'Ocean Freight Co', '11AABCC7198F1Z5', 'INV-2026-9969', '2026-04-30', 301577, 54284, 299166, 53850, 'matched', 0, NULL, now(), now()),
  ('grd22', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1009', 'Secure Printers', '25AABCL3235F1Z5', 'INV-2026-1884', '2026-05-20', 293948, 52911, 298470, 53725, 'matched', 0, NULL, now(), now()),
  ('grd23', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1003', 'Tech Supplies Ltd', '30AABCH3941F1Z5', 'INV-2026-7640', '2026-05-10', 419447, 75500, 424193, 76355, 'matched', 0, NULL, now(), now()),
  ('grd24', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1007', 'Allied Services', '17AABCN7939F1Z5', 'INV-2026-1786', '2026-06-09', 268249, 48285, 270780, 48740, 'matched', 0, NULL, now(), now()),
  ('grd25', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'RUN-1009', 'City Raw Materials', '31AABCC5388F1Z5', 'INV-2026-8041', '2026-05-19', 176045, 31688, 173043, 31148, 'matched', 0, NULL, now(), now());
