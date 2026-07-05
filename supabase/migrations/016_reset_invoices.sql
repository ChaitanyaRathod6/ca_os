-- 016_reset_invoices.sql
-- Drop old invoices table and recreate with data from Google Sheets export
-- C001-C010 placeholder clients inserted by 015_reset_mis_reports.sql (ON CONFLICT DO NOTHING)
-- FK is nullable for rows with NULL client_ref_id (stub/bulk rows)

DROP TABLE IF EXISTS invoices CASCADE;

CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  invoice_no TEXT,
  date DATE,
  amount INTEGER DEFAULT 0,
  tax_amount INTEGER DEFAULT 0,
  total INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',
  vendor TEXT,
  vendor_gstin TEXT,
  category TEXT,
  ocr_data JSONB,
  tally_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_invoices_client ON invoices(client_id);
CREATE INDEX idx_invoices_status ON invoices(status);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_invoices" ON invoices
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_invoices" ON invoices
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_invoices" ON invoices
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

ALTER TABLE invoices REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE invoices;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_invoices BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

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

INSERT INTO invoices
  (id, owner_id, client_id, invoice_no, date, amount, tax_amount, total, status, vendor, vendor_gstin, category, created_at, updated_at)
VALUES
  ('I001', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-001', '2026-01-05', 468499, 84330, 552829, 'paid', 'Azure Cloud Services', '29AABCK1234F1Z5', 'Software', now(), now()),
  ('I002', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-002', '2026-01-15', 325600, 58608, 384208, 'paid', 'AWS India', '29AAECS5678F1Z6', 'Infrastructure', now(), now()),
  ('I003', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-003', '2026-02-03', 89200, 16056, 105256, 'paid', 'Google Workspace', '29AABCG9012F1Z7', 'Software', now(), now()),
  ('I004', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-004', '2026-02-14', 215400, 38772, 254172, 'paid', 'DigitalOcean', '29AAECD3456F1Z8', 'Infrastructure', now(), now()),
  ('I005', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-005', '2026-03-08', 542000, 97560, 639560, 'paid', 'Salesforce', '29AABCS7890F1Z9', 'Software', now(), now()),
  ('I006', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-006', '2026-03-22', 184500, 33210, 217710, 'paid', 'Twilio', '29AAECT1234F1Z0', 'Communication', now(), now()),
  ('I007', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-007', '2026-04-06', 312000, 56160, 368160, 'paid', 'HubSpot', '29AABCH5678F1Z1', 'Software', now(), now()),
  ('I008', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-008', '2026-04-18', 278500, 50130, 328630, 'paid', 'MongoDB Atlas', '29AAECM9012F1Z2', 'Database', now(), now()),
  ('I009', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-009', '2026-05-02', 156300, 28134, 184434, 'sent', 'DataDog', '29AABCD3456F1Z3', 'Monitoring', now(), now()),
  ('I010', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C001', 'INV-2026-010', '2026-05-20', 225000, 40500, 265500, 'sent', 'GitHub Enterprise', '29AAECG7890F1Z4', 'Development', now(), now()),
  ('I011', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-011', '2026-01-08', 184000, 33120, 217120, 'paid', 'Metro Wholesale', '27AAABC1234F1Z5', 'Wholesale', now(), now()),
  ('I012', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-012', '2026-01-21', 142000, 25560, 167560, 'paid', 'Reliance Retail', '27AAARR5678F1Z6', 'Retail', now(), now()),
  ('I013', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-013', '2026-02-05', 168000, 30240, 198240, 'paid', 'DMart', '27AAADM9012F1Z7', 'Retail', now(), now()),
  ('I014', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-014', '2026-02-17', 125000, 22500, 147500, 'paid', 'ITC Limited', '27AAACI3456F1Z8', 'FMCG', now(), now()),
  ('I015', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-015', '2026-03-10', 158000, 28440, 186440, 'paid', 'Amul Dairy', '27AAAA7890F1Z9', 'Dairy', now(), now()),
  ('I016', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-016', '2026-03-24', 132000, 23760, 155760, 'paid', 'Parle Products', '27AAAP1234F1Z0', 'FMCG', now(), now()),
  ('I017', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-017', '2026-04-03', 195000, 35100, 230100, 'paid', 'Nestle India', '27AAAN5678F1Z1', 'FMCG', now(), now()),
  ('I018', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-018', '2026-04-19', 210000, 37800, 247800, 'paid', 'Hindustan Unilever', '27AAAH9012F1Z2', 'FMCG', now(), now()),
  ('I019', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-019', '2026-05-07', 118000, 21240, 139240, 'paid', 'Britannia', '27AAAB3456F1Z3', 'Food', now(), now()),
  ('I020', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C002', 'INV-2026-020', '2026-05-22', 165000, 29700, 194700, 'paid', 'Godrej Consumer', '27AAAG7890F1Z4', 'Consumer Goods', now(), now()),
  ('I021', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-021', '2026-02-10', 620000, 111600, 731600, 'paid', 'Tata Motors', '27AAATC1234F1Z5', 'Automotive', now(), now()),
  ('I022', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-022', '2026-02-25', 485000, 87300, 572300, 'paid', 'Bharat Petroleum', '27AAABP5678F1Z6', 'Fuel', now(), now()),
  ('I023', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-023', '2026-03-08', 510000, 91800, 601800, 'paid', 'Ashok Leyland', '27AAAL9012F1Z7', 'Automotive', now(), now()),
  ('I024', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-024', '2026-03-21', 450000, 81000, 531000, 'paid', 'Indian Oil', '27AAAI3456F1Z8', 'Fuel', now(), now()),
  ('I025', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-025', '2026-04-05', 280000, 50400, 330400, 'paid', 'CEAT Tyres', '27AAAC7890F1Z9', 'Automotive', now(), now()),
  ('I026', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-026', '2026-04-18', 195000, 35100, 230100, 'paid', 'HP Lubricants', '27AAAH1234F1Z0', 'Automotive', now(), now()),
  ('I027', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-027', '2026-05-03', 550000, 99000, 649000, 'sent', 'Mahindra Logistics', '27AAAM5678F1Z1', 'Logistics', now(), now()),
  ('I028', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-028', '2026-05-16', 165000, 29700, 194700, 'sent', 'Castrol India', '27AAACA9012F1Z2', 'Automotive', now(), now()),
  ('I029', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-029', '2026-06-02', 380000, 68400, 448400, 'sent', 'VRL Logistics', '27AAAV3456F1Z3', 'Logistics', now(), now()),
  ('I030', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C003', 'INV-2026-030', '2026-06-15', 210000, 37800, 247800, 'sent', 'Exide Industries', '27AAAE7890F1Z4', 'Batteries', now(), now()),
  ('I031', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-031', '2026-01-12', 856000, 154080, 1010080, 'paid', 'UltraTech Cement', '36AAAU1234F1Z5', 'Cement', now(), now()),
  ('I032', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-032', '2026-01-28', 1200000, 216000, 1416000, 'paid', 'Tata Steel', '36AAAT5678F1Z6', 'Steel', now(), now()),
  ('I033', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-033', '2026-02-08', 950000, 171000, 1121000, 'paid', 'JSW Steel', '36AAAJ9012F1Z7', 'Steel', now(), now()),
  ('I034', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-034', '2026-02-22', 720000, 129600, 849600, 'paid', 'ACC Cement', '36AAAAC3456F1Z8', 'Cement', now(), now()),
  ('I035', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-035', '2026-03-06', 580000, 104400, 684400, 'paid', 'Asian Paints', '36AAAA7890F1Z9', 'Paints', now(), now()),
  ('I036', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-036', '2026-03-19', 420000, 75600, 495600, 'paid', 'Birla White', '36AAAB1234F1Z0', 'Cement', now(), now()),
  ('I037', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-037', '2026-04-04', 1100000, 198000, 1298000, 'paid', 'Jindal Steel', '36AAAJ5678F1Z1', 'Steel', now(), now()),
  ('I038', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-038', '2026-04-17', 350000, 63000, 413000, 'paid', 'Supreme Industries', '36AAAS9012F1Z2', 'PVC Pipes', now(), now()),
  ('I039', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-039', '2026-05-02', 880000, 158400, 1038400, 'draft', 'Ramco Cements', '36AAAR3456F1Z3', 'Cement', now(), now()),
  ('I040', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C004', 'INV-2026-040', '2026-05-21', 1050000, 189000, 1239000, 'draft', 'SAIL', '36AAAS7890F1Z4', 'Steel', now(), now()),
  ('I041', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-041', '2026-02-04', 215000, 38700, 253700, 'paid', 'Patanjali Foods', '09AAAP1234F1Z5', 'FMCG', now(), now()),
  ('I042', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-042', '2026-02-16', 188000, 33840, 221840, 'paid', 'Dabur India', '09AAAD5678F1Z6', 'Ayurveda', now(), now()),
  ('I043', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-043', '2026-03-05', 245000, 44100, 289100, 'paid', 'Marico Limited', '09AAAM9012F1Z7', 'FMCG', now(), now()),
  ('I044', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-044', '2026-03-18', 172000, 30960, 202960, 'paid', 'Colgate Palmolive', '09AAAC3456F1Z8', 'Personal Care', now(), now()),
  ('I045', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-045', '2026-04-02', 298000, 53640, 351640, 'paid', 'Johnson & Johnson', '09AAAJ7890F1Z9', 'Healthcare', now(), now()),
  ('I046', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-046', '2026-04-14', 165000, 29700, 194700, 'paid', 'Nivea India', '09AAAN1234F1Z0', 'Personal Care', now(), now()),
  ('I047', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-047', '2026-05-06', 310000, 55800, 365800, 'paid', 'Procter & Gamble', '09AAAP5678F1Z1', 'Consumer Goods', now(), now()),
  ('I048', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-048', '2026-05-19', 198000, 35640, 233640, 'paid', 'Emami Limited', '09AAAE9012F1Z2', 'Personal Care', now(), now()),
  ('I049', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-049', '2026-06-04', 225000, 40500, 265500, 'draft', 'Bajaj Consumer', '09AAAB3456F1Z3', 'FMCG', now(), now()),
  ('I050', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C005', 'INV-2026-050', '2026-06-17', 185000, 33300, 218300, 'draft', 'Wipro Consumer', '09AAAW7890F1Z4', 'Consumer Goods', now(), now()),
  ('I051', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-051', '2026-03-03', 820000, 147600, 967600, 'paid', 'MMTC Limited', '07AAAM1234F1Z5', 'Gold Bullion', now(), now()),
  ('I052', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-052', '2026-03-17', 750000, 135000, 885000, 'paid', 'Rajesh Exports', '07AAAR5678F1Z6', 'Gold Jewellery', now(), now()),
  ('I053', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-053', '2026-04-02', 680000, 122400, 802400, 'paid', 'PC Jeweller', '07AAAP9012F1Z7', 'Diamond', now(), now()),
  ('I054', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-054', '2026-04-15', 890000, 160200, 1050200, 'paid', 'Malabar Gold', '07AAAM3456F1Z8', 'Gold Jewellery', now(), now()),
  ('I055', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-055', '2026-05-01', 960000, 172800, 1132800, 'paid', 'Tanishq', '07AAAT7890F1Z9', 'Diamond Jewellery', now(), now()),
  ('I056', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-056', '2026-05-14', 720000, 129600, 849600, 'paid', 'Kalyan Jewellers', '07AAAK1234F1Z0', 'Gold Jewellery', now(), now()),
  ('I057', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-057', '2026-06-03', 650000, 117000, 767000, 'draft', 'Gitanjali Gems', '07AAAG5678F1Z1', 'Diamond', now(), now()),
  ('I058', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-058', '2026-06-16', 780000, 140400, 920400, 'draft', 'TBZ Jewellers', '07AAAT9012F1Z2', 'Gold Jewellery', now(), now()),
  ('I059', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-059', '2026-01-05', 550000, 99000, 649000, 'paid', 'Senco Gold', '07AAAS3456F1Z3', 'Gold Jewellery', now(), now()),
  ('I060', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C006', 'INV-2026-060', '2026-01-20', 620000, 111600, 731600, 'paid', 'Joy Alukkas', '07AAAJ7890F1Z4', 'Diamond Jewellery', now(), now()),
  ('I061', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-061', '2026-01-04', 380000, 68400, 448400, 'paid', 'Google Cloud', '27AAAG1234F1Z5', 'Cloud', now(), now()),
  ('I062', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-062', '2026-01-15', 125000, 22500, 147500, 'paid', 'JetBrains', '27AAAJ5678F1Z6', 'Software', now(), now()),
  ('I063', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-063', '2026-02-03', 92000, 16560, 108560, 'paid', 'Cloudflare', '27AAAC9012F1Z7', 'CDN', now(), now()),
  ('I064', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-064', '2026-02-16', 186000, 33480, 219480, 'paid', 'Slack Technologies', '27AAAS3456F1Z8', 'Communication', now(), now()),
  ('I065', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-065', '2026-03-05', 245000, 44100, 289100, 'paid', 'Zoho Corp', '27AAAZ7890F1Z9', 'CRM', now(), now()),
  ('I066', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-066', '2026-03-20', 112000, 20160, 132160, 'paid', 'Figma', '27AAAF1234F1Z0', 'Design', now(), now()),
  ('I067', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-067', '2026-05-02', 85000, 15300, 100300, 'draft', 'Sentry.io', '27AAAS5678F1Z1', 'Monitoring', now(), now()),
  ('I068', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-068', '2026-05-19', 98000, 17640, 115640, 'draft', 'Linear App', '27AAAL9012F1Z2', 'Project Mgmt', now(), now()),
  ('I069', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-069', '2026-06-03', 145000, 26100, 171100, 'draft', 'Vercel', '27AAAV3456F1Z3', 'Hosting', now(), now()),
  ('I070', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C007', 'INV-2026-070', '2026-06-17', 210000, 37800, 247800, 'draft', 'Atlassian', '27AAAA7890F1Z4', 'Software', now(), now()),
  ('I071', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-071', '2026-02-05', 380000, 68400, 448400, 'paid', 'PepperBoard India', '32AAAP1234F1Z5', 'Spices', now(), now()),
  ('I072', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-072', '2026-02-18', 420000, 75600, 495600, 'paid', 'Cardamom Board', '32AAAC5678F1Z6', 'Spices', now(), now()),
  ('I073', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-073', '2026-03-08', 350000, 63000, 413000, 'paid', 'Spices Board India', '32AAAS9012F1Z7', 'Spices', now(), now()),
  ('I074', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-074', '2026-03-22', 280000, 50400, 330400, 'paid', 'Eastern Condiments', '32AAAE3456F1Z8', 'Spices', now(), now()),
  ('I075', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-075', '2026-04-04', 450000, 81000, 531000, 'paid', 'MDH Spices', '32AAAM7890F1Z9', 'Spices', now(), now()),
  ('I076', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-076', '2026-04-16', 390000, 70200, 460200, 'paid', 'Everest Spices', '32AAAE1234F1Z0', 'Spices', now(), now()),
  ('I077', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-077', '2026-05-03', 520000, 93600, 613600, 'paid', 'Synthite Industries', '32AAAS5678F1Z1', 'Oleoresins', now(), now()),
  ('I078', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-078', '2026-05-17', 480000, 86400, 566400, 'paid', 'AVT McCormick', '32AAAA9012F1Z2', 'Spices', now(), now()),
  ('I079', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-079', '2026-06-04', 320000, 57600, 377600, 'draft', 'Badshah Masala', '32AAAB3456F1Z3', 'Spices', now(), now()),
  ('I080', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C008', 'INV-2026-080', '2026-06-19', 365000, 65700, 430700, 'draft', 'Catch Spices', '32AAAC7890F1Z4', 'Spices', now(), now()),
  ('I081', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-081', '2026-03-04', 420000, 75600, 495600, 'paid', 'Maruti Suzuki', '07AAAM1234F1Z5', 'Automotive Parts', now(), now()),
  ('I082', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-082', '2026-03-19', 385000, 69300, 454300, 'paid', 'Hyundai India', '07AAAH5678F1Z6', 'Automotive Parts', now(), now()),
  ('I083', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-083', '2026-04-02', 265000, 47700, 312700, 'paid', 'Bosch Limited', '07AAAB9012F1Z7', 'Auto Electricals', now(), now()),
  ('I084', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-084', '2026-04-15', 198000, 35640, 233640, 'paid', 'Amara Raja Batteries', '07AAAA3456F1Z8', 'Batteries', now(), now()),
  ('I085', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-085', '2026-05-01', 310000, 55800, 365800, 'paid', 'Apollo Tyres', '07AAAA7890F1Z9', 'Tyres', now(), now()),
  ('I086', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-086', '2026-05-16', 180000, 32400, 212400, 'paid', 'Varroc Engineering', '07AAAV1234F1Z0', 'Lighting', now(), now()),
  ('I087', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-087', '2026-01-03', 145000, 26100, 171100, 'paid', 'Sundram Fasteners', '07AAAS5678F1Z1', 'Fasteners', now(), now()),
  ('I088', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-088', '2026-01-18', 225000, 40500, 265500, 'paid', 'Lucas TVS', '07AAAL9012F1Z2', 'Auto Electricals', now(), now()),
  ('I089', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-089', '2026-06-03', 195000, 35100, 230100, 'draft', 'Minda Industries', '07AAAM3456F1Z3', 'Lighting', now(), now()),
  ('I090', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C009', 'INV-2026-090', '2026-06-18', 280000, 50400, 330400, 'draft', 'Motherson Sumi', '07AAAM7890F1Z4', 'Wiring Harness', now(), now()),
  ('I091', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C010', 'INV-2026-091', '2026-04-03', 210000, 37800, 247800, 'paid', 'Bisleri International', '27AAAB1234F1Z5', 'Beverages', now(), now()),
  ('I092', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'C010', NULL, NULL, 285000, 51300, 336300, NULL, 'PepsiCo India', NULL, NULL, now(), now()),
  ('INV-1782844974728', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'CA-20260630-6877', '2026-06-30', 117999, 18000, 135999, 'pending', NULL, NULL, 'Sales', now(), now()),
  ('INV-1782845307586', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'CA-20260630-8027', '2026-06-30', 1179999, 180000, 1359999, 'pending', NULL, NULL, 'Sales', now(), now()),
  ('INV-1782845385641', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'CA-20260630-8815', '2026-06-30', 590000, 90000, 680000, 'pending', NULL, NULL, 'Sales', now(), now()),
  ('INV-1782845487724', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'CA-20260630-2308', '2026-06-30', 1415999, 216000, 1631999, 'pending', NULL, NULL, 'Sales', now(), now()),
  ('INV-1782737049979', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'CA-20260629-6858', '2026-06-29', 590000, 90000, 680000, 'pending', 'CA Practice', '27AAACA1234F1Z9', 'Sales', now(), now()),
  ('INV-1782845662072', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'CA-20260630-1292', '2026-06-30', 590000, 90000, 680000, 'pending', NULL, NULL, 'Sales', now(), now()),
  ('INV-1782845917954', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, now(), now()),
  ('BULK-1782845936996-2524', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, 'INV-2026-00158', '2026-06-29', 23600, 3600, 27200, 'pending', 'ABC Office Supplies Pvt. Ltd.', '24AABCA1234M1Z9', NULL, now(), now()),
  ('BULK-1782845953549-2607', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, 'INV-2026-00158', '2026-06-29', 23600, 3600, 27200, 'pending', 'ABC Office Supplies Pvt. Ltd.', '24AABCA1234M1Z9', NULL, now(), now()),
  ('INV-1782846676480', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'CA-20260630-2655', '2026-06-30', 2714000, 414000, 3128000, 'pending', NULL, NULL, 'Sales', now(), now()),
  ('INV-1782848018595', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'CA-20260630-8841', '2026-06-30', 2713996, 413999, 3127995, 'pending', NULL, NULL, 'Sales', now(), now()),
  ('INV-1782940966248', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'CA-20260701-0720', '2026-07-01', 5900000, 900000, 6800000, 'pending', NULL, NULL, 'Sales', now(), now()),
  ('INV-1782986096197', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, now(), now()),
  ('INV-1782729645127', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, 'INV-2026-00158', '2026-06-29', 23600, 3600, 27200, NULL, 'ABC Office Supplies Pvt. Ltd.', '24AABCA1234M1Z9', 'Purchase (based on context as invoice is billed to XYZ Technologies for office supplies)', now(), now()),
  ('INV-1782986575713', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'CA-20260702-4078', '2026-07-02', 7079999, 1080000, 8159999, 'pending', NULL, NULL, 'Sales', now(), now()),
  ('BULK-1782987013553-2705', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, 0, 0, 0, 'pending', NULL, NULL, NULL, now(), now()),
  ('BULK-1782987024971-5823', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, 0, 0, 0, 'pending', NULL, NULL, NULL, now(), now()),
  ('BULK-1782987034475-8180', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, NULL, NULL, 0, 0, 0, 'pending', NULL, NULL, NULL, now(), now()),
  ('BULK-1782987242181-2998', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, 'INV-2026-00158', '2026-06-29', 23600, 3600, 27200, 'pending', 'ABC Office Supplies Pvt. Ltd.', '24AABCA1234M1Z9', NULL, now(), now()),
  ('BULK-1782987258396-262', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, 'INV-2026-00158', '2026-06-29', 23600, 3600, 27200, 'pending', 'ABC Office Supplies Pvt. Ltd.', '24AABCA1234M1Z9', NULL, now(), now()),
  ('BULK-1782987279527-1619', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, NULL, 'INV-2026-00158', '2026-06-29', 23600, 3600, 27200, 'pending', 'ABC Office Supplies Pvt. Ltd.', '24AABCA1234M1Z9', NULL, now(), now());
