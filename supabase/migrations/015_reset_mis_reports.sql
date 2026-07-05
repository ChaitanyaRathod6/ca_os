-- 015_reset_mis_reports.sql
-- Drop old mis_reports table and recreate with data from Google Sheets export
-- C001-C010 are placeholder client IDs not in real clients table - insert them first
-- 'client' TEXT column stores client name directly (misReports not in FK_NAME_RESOLVE)

DROP TABLE IF EXISTS mis_reports CASCADE;

CREATE TABLE mis_reports (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  client TEXT,
  month TEXT NOT NULL,
  status TEXT DEFAULT 'generated',
  generated_at DATE,
  highlights TEXT[] DEFAULT '{}',
  sent_to TEXT,
  opened BOOLEAN DEFAULT false,
  file_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_mis_owner ON mis_reports(owner_id);
CREATE INDEX idx_mis_client ON mis_reports(client_id);

ALTER TABLE mis_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_mis_reports" ON mis_reports
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_mis_reports" ON mis_reports
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_mis_reports" ON mis_reports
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

ALTER TABLE mis_reports REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE mis_reports;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_mis_reports BEFORE UPDATE ON mis_reports FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO clients (id, owner_id, firm_name, gstin, pan, contact_name, phone, email, address, services, status, next_deadline, open_notices, tally_status, assigned_to, turnover_display, turnover_cr)
VALUES
  ('C001', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Global Tech Solutions', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C002', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Ramesh Trading Co', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C003', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'BlueSky Logistics', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C004', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Reddy Builders', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C005', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Venkatesh & Sons', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C006', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Mehta Jewelers', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C007', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Pune IT Services', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C008', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Kerala Spices Export', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C009', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Delhi Automotives', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C010', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sharma Enterprises', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO mis_reports
  (id, owner_id, client_id, client, month, status, generated_at, highlights, sent_to, opened, created_at, updated_at)
VALUES
  ('M001', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'Global Tech Solutions', 'Jan 2026', 'sent', '2026-02-01', ARRAY['Revenue up 12% MoM to ₹42.5 L','Receivables reduced by 8 days','ITR filing completed on time']::text[], 'priya@firm.com', true, '2026-02-01', now()),
  ('M002', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'Global Tech Solutions', 'February 2026', 'sent', '2026-03-02', ARRAY['Revenue grew 15% to ₹45.8 L','New project signed worth ₹18 L','Cash reserves healthy at ₹9.2 L']::text[], 'priya@firm.com', true, '2026-03-02', now()),
  ('M003', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'Global Tech Solutions', 'Mar 2026', 'sent', '2026-04-01', ARRAY['Revenue at ₹48.2 L MoM','Receivables cycle at 43 days','Working capital ratio at 1.5']::text[], 'priya@firm.com', true, '2026-04-01', now()),
  ('M004', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'Global Tech Solutions', 'Apr 2026', 'approved', '2026-05-02', ARRAY['Revenue stable at ₹47.5 L','GST audit completed clean','TDS returns filed for Q4']::text[], 'priya@firm.com', false, '2026-05-02', now()),
  ('M005', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'Global Tech Solutions', 'May 2026', 'draft', '2026-06-01', ARRAY['Revenue crossed ₹52 L milestone','Q1 advance tax paid ₹3.2 L','New employee onboarded']::text[], 'mgr@firm.com', false, '2026-06-01', now()),
  ('M006', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'Ramesh Trading Co', 'Jan 2026', 'sent', '2026-02-03', ARRAY['Revenue at ₹16.2 L MoM','Inventory turnover at 5.2x','Cash flow positive ₹1.5 L']::text[], 'rahul@firm.com', true, '2026-02-03', now()),
  ('M007', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'Ramesh Trading Co', 'Feb 2026', 'sent', '2026-03-04', ARRAY['Revenue declined 3% to ₹15.8 L','Supplier credit extended','GSTR-1 filed on time']::text[], 'rahul@firm.com', true, '2026-03-04', now()),
  ('M008', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'Ramesh Trading Co', 'Mar 2026', 'in_review', '2026-04-02', ARRAY['Revenue at ₹14.5 L','Aged stock ₹3.1 L flagged','Profit margin squeezed 1.4%']::text[], 'rahul@firm.com', false, '2026-04-02', now()),
  ('M009', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'Ramesh Trading Co', 'Apr 2026', 'sent', '2026-05-03', ARRAY['Revenue recovered to ₹17.2 L','New vendor tie-up for bulk','Operating cost reduced by ₹12K']::text[], 'rahul@firm.com', true, '2026-05-03', now()),
  ('M010', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'Ramesh Trading Co', 'May 2026', 'sent', '2026-06-02', ARRAY['Revenue at ₹18.5 L peak','Cash burn at ₹3.5 L','2 wholesale contracts renewed']::text[], 'rahul@firm.com', true, '2026-06-02', now()),
  ('M011', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'BlueSky Logistics', 'Feb 2026', 'sent', '2026-03-05', ARRAY['Revenue at ₹48 L','Fuel costs down 8%','EBITDA margin stable at 12%']::text[], 'amit@firm.com', true, '2026-03-05', now()),
  ('M012', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'BlueSky Logistics', 'Mar 2026', 'in_review', '2026-04-03', ARRAY['Revenue grew to ₹50.2 L','Fleet maintenance up 12%','12 new delivery contracts onboarded']::text[], 'amit@firm.com', false, '2026-04-03', now()),
  ('M013', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'BlueSky Logistics', 'Apr 2026', 'sent', '2026-05-04', ARRAY['Revenue at ₹52 L','Route optimization saved ₹1.8 L','Debt service coverage at 2.1']::text[], 'amit@firm.com', true, '2026-05-04', now()),
  ('M014', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'BlueSky Logistics', 'May 2026', 'in_review', '2026-06-03', ARRAY['Revenue hit ₹55.8 L','Fuel savings of ₹1.4 L this month','DSCR improved to 2.3']::text[], 'amit@firm.com', false, '2026-06-03', now()),
  ('M015', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'BlueSky Logistics', 'June 2026', 'draft', '2026-06-28', ARRAY['Revenue projected ₹58 L','Monsoon contingency budget ₹5 L','Driver training program started']::text[], 'amit@firm.com', false, '2026-06-28', now()),
  ('M016', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'Reddy Builders', 'Jan 2026', 'sent', '2026-02-04', ARRAY['Revenue at ₹58 L','Phase 1 completed on time','Material cost within 3% of budget']::text[], 'neha@firm.com', true, '2026-02-04', now()),
  ('M017', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'Reddy Builders', 'Feb 2026', 'sent', '2026-03-06', ARRAY['Revenue grew to ₹65 L','Slab casting of Block B done','Labour shortage delayed site 12 days']::text[], 'neha@firm.com', true, '2026-03-06', now()),
  ('M018', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'Reddy Builders', 'Mar 2026', 'sent', '2026-04-04', ARRAY['Revenue at ₹72 L','Steel procurement locked at fixed price','3 new tenders submitted']::text[], 'neha@firm.com', true, '2026-04-04', now()),
  ('M019', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'Reddy Builders', 'Apr 2026', 'in_review', '2026-05-05', ARRAY['Revenue reached ₹76 L','Project A billing milestone ₹42 L','Workforce gap of 35 addressed']::text[], 'neha@firm.com', false, '2026-05-05', now()),
  ('M020', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'Reddy Builders', 'May 2026', 'in_review', '2026-06-04', ARRAY['Revenue peaked at ₹82.5 L','Material cost variance +4%','Block C foundation completed ahead of schedule']::text[], 'neha@firm.com', false, '2026-06-04', now()),
  ('M021', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'Venkatesh & Sons', 'February 2026', 'sent', '2026-03-07', ARRAY['Revenue at ₹27.5 L','Sales volume 2850 units','Marketing ROI improved to 1.8']::text[], 'C005@firm.com', true, '2026-03-07', now()),
  ('M022', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'Venkatesh & Sons', 'Mar 2026', 'sent', '2026-04-05', ARRAY['Revenue stable at ₹28 L','Cash reserves ₹8 L','New product line launched']::text[], 'C005@firm.com', true, '2026-04-05', now()),
  ('M023', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'Venkatesh & Sons', 'April 2026', 'sent', '2026-05-06', ARRAY['Revenue at ₹28.2 L','Operating expense ₹5.2 L','2 distribution partners added']::text[], 'C005@firm.com', true, '2026-05-06', now()),
  ('M024', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'Venkatesh & Sons', 'May 2026', 'sent', '2026-06-05', ARRAY['Revenue marginally at ₹28.4 L','Marketing ROI at 2.1x','Cash reserves cover 2.8 months']::text[], 'C005@firm.com', true, '2026-06-05', now()),
  ('M025', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'Venkatesh & Sons', 'Jun 2026', 'draft', '2026-06-29', ARRAY['Revenue projected ₹29 L','Q2 budget approved ₹8.5 L','Staff bonus planned ₹1.2 L']::text[], 'C005@firm.com', false, '2026-06-29', now()),
  ('M026', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'Mehta Jewelers', 'Mar 2026', 'sent', '2026-04-06', ARRAY['Revenue at ₹42 L','Gold price stable at ₹5980/g','Gross margin healthy at 16%']::text[], 'C006@firm.com', true, '2026-04-06', now()),
  ('M027', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'Mehta Jewelers', 'April 2026', 'sent', '2026-05-07', ARRAY['Revenue grew to ₹50 L','Festive advance bookings ₹12 L','Security systems upgraded']::text[], 'C006@firm.com', true, '2026-05-07', now()),
  ('M028', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'Mehta Jewelers', 'May 2026', 'in_review', '2026-06-06', ARRAY['Revenue at ₹52 L','Gold price spike to ₹6442/g','Margin compressed to 14.6%','Advance bookings up 20%']::text[], 'C006@firm.com', false, '2026-06-06', now()),
  ('M029', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'Mehta Jewelers', 'Jun 2026', 'draft', '2026-06-27', ARRAY['Revenue projected ₹54 L','Wedding season prep started','New Karol Bagh showroom approved']::text[], 'C006@firm.com', false, '2026-06-27', now()),
  ('M030', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'Mehta Jewelers', 'Jan 2026', 'sent', '2026-02-05', ARRAY['Revenue at ₹38 L','Diamond segment grew 10%','Hallmarking compliance completed']::text[], 'C006@firm.com', true, '2026-02-05', now()),
  ('M031', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'Pune IT Services', 'Jan 2026', 'sent', '2026-02-06', ARRAY['Revenue at ₹20 L','CAC reduced to ₹4500','3 new enterprise clients signed']::text[], 'C007@firm.com', true, '2026-02-06', now()),
  ('M032', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'Pune IT Services', 'Feb 2026', 'sent', '2026-03-08', ARRAY['Revenue grew to ₹23 L','Employee headcount 120','Software license cost down 18%']::text[], 'C007@firm.com', true, '2026-03-08', now()),
  ('M033', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'Pune IT Services', 'Mar 2026', 'sent', '2026-04-07', ARRAY['Revenue at ₹24 L','Attrition rate 15% flagged','Training budget increased ₹2 L']::text[], 'C007@firm.com', true, '2026-04-07', now()),
  ('M034', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'Pune IT Services', 'May 2026', 'in_review', '2026-06-07', ARRAY['Revenue at ₹26 L','Dedicated hosting costs optimized','Next.js migration 60% done']::text[], 'C007@firm.com', false, '2026-06-07', now()),
  ('M035', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'Pune IT Services', 'June 2026', 'draft', '2026-06-30', ARRAY['Revenue projected ₹27.5 L','4 new contracts in pipeline','AWS credits ₹2 L received']::text[], 'C007@firm.com', false, '2026-06-30', now()),
  ('M036', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'Kerala Spices Export', 'Feb 2026', 'sent', '2026-03-09', ARRAY['Export volume 6500 kg','Pepper prices strong at ₹620/kg','Forex gain ₹1.8 L']::text[], 'C008@firm.com', true, '2026-03-09', now()),
  ('M037', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'Kerala Spices Export', 'March 2026', 'sent', '2026-04-08', ARRAY['Revenue at ₹28 L','Ocean freight rates up 18%','Cardamom export demand surged']::text[], 'C008@firm.com', true, '2026-04-08', now()),
  ('M038', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'Kerala Spices Export', 'Apr 2026', 'sent', '2026-05-08', ARRAY['Revenue grew to ₹31 L','4 new buyer contracts in EU','Fumigation charges reduced by ₹45K']::text[], 'C008@firm.com', true, '2026-05-08', now()),
  ('M039', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'Kerala Spices Export', 'May 2026', 'sent', '2026-06-08', ARRAY['Revenue hit ₹38.5 L','Export volume surged 25% to 8200 kg','Forex gains of ₹2.5 L']::text[], 'C008@firm.com', true, '2026-06-08', now()),
  ('M040', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'Kerala Spices Export', 'June 2026', 'in_review', '2026-06-25', ARRAY['Revenue projected ₹42 L','Rainy season logistics plan ready','Organic certification renewed']::text[], 'C008@firm.com', false, '2026-06-25', now()),
  ('M041', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'Delhi Automotives', 'Mar 2026', 'sent', '2026-04-09', ARRAY['Revenue at ₹21 L','Service revenue overtook spare parts','GST compliance verified']::text[], 'C009@firm.com', true, '2026-04-09', now()),
  ('M042', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'Delhi Automotives', 'April 2026', 'sent', '2026-05-09', ARRAY['Revenue grew to ₹25 L','Inventory holding reduced to 45 days','Working capital freed ₹3.6 L']::text[], 'C009@firm.com', true, '2026-05-09', now()),
  ('M043', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'Delhi Automotives', 'May 2026', 'sent', '2026-06-09', ARRAY['Revenue at ₹26 L','Net profit margin 8%','Service revenue ₹14.2 L vs spare parts ₹11.8 L']::text[], 'C009@firm.com', true, '2026-06-09', now()),
  ('M044', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'Delhi Automotives', 'Jan 2026', 'sent', '2026-02-07', ARRAY['Revenue at ₹18 L','EV service bay inaugurated','New Hyundai service contract']::text[], 'C009@firm.com', true, '2026-02-07', now()),
  ('M045', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'Delhi Automotives', 'Jun 2026', 'draft', '2026-06-26', ARRAY['Revenue projected ₹28 L','Monsoon service camp planned','15 new mechanics hired']::text[], 'C009@firm.com', false, '2026-06-26', now()),
  ('M046', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C010', 'Sharma Enterprises', 'April 2026', 'sent', '2026-05-10', ARRAY['Revenue at ₹27 L','Bulk procurement discounts secured','COGS down 4.2% to ₹18.3 L']::text[], 'C010@firm.com', true, '2026-05-10', now()),
  ('M047', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C010', 'Sharma Enterprises', 'May 2026', 'sent', '2026-06-10', ARRAY['Revenue at ₹30 L','Operating expense at ₹5.4 L within budget','Net income ₹2.6 L margin 8.7%']::text[], 'C010@firm.com', true, '2026-06-10', now()),
  ('M048', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C010', 'Sharma Enterprises', 'Jun 2026', 'sent', '2026-06-24', ARRAY['Revenue projected ₹31 L','New FMCG distribution deal','Warehouse expansion approved']::text[], 'C010@firm.com', true, '2026-06-24', now()),
  ('M049', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C010', 'Sharma Enterprises', 'Jan 2026', 'sent', '2026-02-08', ARRAY['Revenue at ₹24 L','Cold storage lease renewed','Transport fleet upgraded 3 trucks']::text[], 'C010@firm.com', true, '2026-02-08', now()),
  ('M050', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C010', 'Sharma Enterprises', 'Feb 2026', 'sent', '2026-03-10', ARRAY['Revenue grew to ₹25.5 L','Packaging cost reduced 10%','ISO certification audit passed']::text[], 'C010@firm.com', true, '2026-03-10', now());
