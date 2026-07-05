-- 010_reset_clients.sql
-- Drop old clients table and recreate with corrected column names matching app expectations
-- Data from Google Sheets export, mapped to Supabase schema

DROP TABLE IF EXISTS clients CASCADE;

CREATE TABLE clients (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  firm_name TEXT NOT NULL,
  gstin TEXT,
  pan TEXT,
  contact_name TEXT DEFAULT '',
  phone TEXT,
  email TEXT,
  address TEXT,
  services TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'active',
  next_deadline DATE,
  open_notices INTEGER DEFAULT 0,
  tally_status TEXT DEFAULT 'disconnected',
  assigned_to TEXT,
  turnover_display TEXT,
  turnover_cr NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_clients_owner ON clients(owner_id);
CREATE INDEX idx_clients_status ON clients(status);

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_clients" ON clients
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_clients" ON clients
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_clients" ON clients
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

INSERT INTO clients
  (id, owner_id, firm_name, gstin, pan, contact_name, phone, email, address, services, status, next_deadline, open_notices, tally_status, assigned_to, turnover_display, turnover_cr, created_at, updated_at)
VALUES
  ('1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rohit Malhotra & Sons', '36QLPHE6405R1ZT', 'QLPHE6405R', '', '9569403918', 'rohitmalhotraso@gmail.com', '94, Besant Nagar, Mumbai, Maharashtra', ARRAY['itr','roc','tds']::text[], 'active', '2026-09-07', 3, 'disconnected', 'priya.sharma@capractice.com', '₹ 5.6 Cr', 5.6, '2024-02-04', '2026-06-30T21:04:00.851Z'),
  ('2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'chaitanya Choudhury Exporters', '29DTFMN9187A1ZE', 'DTFMN9187A', '', '9166719637', 'ruchichoudhurye@outlook.com', '106, Residency Road, Pune, Maharashtra', ARRAY['audit','itr','tds']::text[], 'active', '2026-10-05', 0, 'disconnected', 'parth@gmail.com', '₹ 18.5 Cr', 18.5, '2025-12-31', '2026-06-26T11:55:23.619Z'),
  ('3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Ritu Bhatia LLP', '02MXLCH2484U1ZW', 'MXLCH2484U', '', '9328244046', 'ritubhatiallp@yahoo.in', '73, Velachery, Nashik, Maharashtra', ARRAY['audit']::text[], 'active', '2026-07-05', 3, 'connected', 'sneha.patel@capractice.com', '₹ 22 Cr', 22.0, '2024-10-21', '2026-03-21'),
  ('4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Anil Patel Exporters', '29NEUCC8457R1ZL', 'NEUCC8457R', '', '9034461281', 'anilpatelexport@yahoo.in', '19, Andheri, Nagpur, Maharashtra', ARRAY['audit','gst','itr','tds']::text[], 'active', '2026-07-25', 1, 'connected', NULL, '₹ 14.8 Cr', 14.8, '2025-03-27', '2026-06-15'),
  ('5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Karan Sen Consultants', '29YEPSY1667Y1ZT', 'YEPSY1667Y', '', '9889618052', 'karansenconsult@company.com', '107, Hazratganj, Thane, Maharashtra', ARRAY['audit']::text[], 'active', '2026-11-29', 2, 'disconnected', NULL, '₹ 3.4 Cr', 3.4, '2024-04-17', '2026-03-06'),
  ('6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Manohar Sharma Agencies', '24TZBWX3817H1ZG', 'TZBWX3817H', '', '9053048509', 'manoharsharmaag@yahoo.in', '27, Saket, Bengaluru, Karnataka', ARRAY['audit']::text[], 'active', '2026-08-01', 0, 'connected', 'amit.verma@capractice.com', '₹ 18.5 Cr', 18.5, '2025-06-09', '2026-05-18'),
  ('7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Vikram Choudhury Associates', '29CFBWD7214Z1ZB', 'CFBWD7214Z', '', '9485904067', 'vikramchoudhury@yahoo.in', '31, Marine Drive, Mysuru, Karnataka', ARRAY['itr']::text[], 'active', '2026-08-03', 3, 'disconnected', NULL, '₹ 22 Cr', 22.0, '2025-10-11', '2026-06-15'),
  ('8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Swati Das & Co.', '05ERDCF9427L1ZG', 'ERDCF9427L', '', '9173670009', 'swatidasco@gmail.com', '54, FC Road, Hubli, Karnataka', ARRAY['gst','itr']::text[], 'active', '2026-09-25', 3, 'disconnected', NULL, '₹ 5.6 Cr', 5.6, '2025-12-09', '2026-04-13'),
  ('9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Madhu Shetty Traders', '16NMHZY9580Y1ZR', 'NMHZY9580Y', '', '9090721455', 'madhushettytrad@yahoo.in', '36, Brigade Road, Mangalore, Karnataka', ARRAY['audit','itr']::text[], 'active', '2026-08-07', 1, 'connected', NULL, '₹ 2.5 Cr', 2.5, '2025-12-21', '2026-06-15'),
  ('10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Anil Kohli Exporters', '08BZFML4040B1ZR', 'BZFML4040B', '', '9836254014', 'anilkohliexport@yahoo.in', '109, MG Road, Belagavi, Karnataka', ARRAY['audit','roc','tds']::text[], 'active', '2026-08-13', 0, 'connected', NULL, '₹ 1.5 Cr', 1.5, '2024-10-09', '2026-03-30'),
  ('11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Kunal Kohli Industries', '03ZXHVW3044W1ZH', 'ZXHVW3044W', '', '9001731678', 'kunalkohliindus@yahoo.in', '20, BTM Layout, Chennai, Tamil Nadu', ARRAY['tds']::text[], 'active', '2026-08-16', 1, 'disconnected', NULL, '₹ 11 Cr', 11.0, '2025-01-28', '2026-05-09'),
  ('12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Vivek Iyer Trading Co', '26VZATW3467H1ZF', 'VZATW3467H', '', '9487437609', 'vivekiyertradin@yahoo.in', '114, Ashok Nagar, Coimbatore, Tamil Nadu', ARRAY['gst','roc']::text[], 'active', '2026-06-18', 1, 'disconnected', NULL, '₹ 2.1 Cr', 2.1, '2024-01-06', '2026-04-21'),
  ('13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sandeep Thakur Solutions', '37TUATY1758G1ZU', 'TUATY1758G', '', '9359562393', 'sandeepthakurso@outlook.com', '39, BTM Layout, Madurai, Tamil Nadu', ARRAY['audit','tds']::text[], 'active', '2026-12-04', 2, 'disconnected', NULL, '₹ 14.8 Cr', 14.8, '2025-07-18', '2026-01-31'),
  ('14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Swati Mishra Corp', '13VMUTG7177E1ZN', 'VMUTG7177E', '', '9797279139', 'swatimishracorp@yahoo.in', '34, Marine Drive, Salem, Tamil Nadu', ARRAY['audit','gst','tds']::text[], 'active', '2026-09-18', 0, 'connected', NULL, '₹ 2.1 Cr', 2.1, '2024-04-28', '2026-03-03'),
  ('15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rekha Pandey LLP', '04ZPBDM5818R1ZW', 'ZPBDM5818R', '', '9549099705', 'rekhapandeyllp@yahoo.in', '6, Indiranagar, Tiruchirappalli, Tamil Nadu', ARRAY['gst','itr']::text[], 'active', '2026-11-28', 0, 'connected', NULL, '₹ 4.1 Cr', 4.1, '2025-10-10', '2026-06-15'),
  ('16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha Patel Exporters', '31YTDLS6573W1ZQ', 'YTDLS6573W', '', '9889734587', 'nehapatelexport@gmail.com', '91, Park Street, Hyderabad, Telangana', ARRAY['itr']::text[], 'active', '2026-09-02', 2, 'connected', NULL, '₹ 1.2 Cr', 1.2, '2025-12-29', '2026-02-23'),
  ('17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sunil Joshi Agencies', '06WVWPZ3971U1ZL', 'WVWPZ3971U', '', '9893487312', 'suniljoshiagenc@company.com', '19, MI Road, Warangal, Telangana', ARRAY['audit']::text[], 'active', '2026-10-02', 4, 'disconnected', NULL, '₹ 5.6 Cr', 5.6, '2024-02-08', '2026-02-09'),
  ('18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Mahesh Nair Solutions', '29CRCTR6806H1ZM', 'CRCTR6806H', '', '9936703268', 'maheshnairsolut@gmail.com', '58, SP Road, Nizamabad, Telangana', ARRAY['audit','itr']::text[], 'active', '2026-09-09', 3, 'connected', NULL, '₹ 8.5 Cr', 8.5, '2025-12-20', '2026-04-15'),
  ('19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Vikram Pandey Services', '35HGDMX1433D1ZC', 'HGDMX1433D', '', '9752744733', 'vikrampandeyser@gmail.com', '35, FC Road, Karimnagar, Telangana', ARRAY['audit','gst','itr','roc']::text[], 'active', '2026-07-12', 1, 'connected', NULL, '₹ 1.5 Cr', 1.5, '2025-07-09', '2026-03-08'),
  ('20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Preeti Naidu Industries', '37WRZXK3057R1ZA', 'WRZXK3057R', '', '9092039712', 'preetinaiduindu@company.com', '85, Anna Nagar, Khammam, Telangana', ARRAY['audit','itr','roc','tds']::text[], 'active', '2026-09-30', 0, 'disconnected', NULL, '₹ 14.8 Cr', 14.8, '2024-04-14', '2026-05-17'),
  ('21', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Madhu Sen Solutions', '35FQMBQ6335B1ZK', 'FQMBQ6335B', '', '9314124689', 'madhusensolutio@gmail.com', '71, FC Road, Kolkata, West Bengal', ARRAY['gst','itr','roc']::text[], 'active', '2026-12-05', 4, 'connected', NULL, '₹ 1.2 Cr', 1.2, '2025-07-21', '2026-02-27'),
  ('22', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Anjali Kumar Solutions', '30AEBEX4921S1ZQ', 'AEBEX4921S', '', '9451023441', 'anjalikumarsolu@gmail.com', '36, Ashok Nagar, Howrah, West Bengal', ARRAY['audit','gst','itr','roc']::text[], 'active', '2026-11-09', 1, 'disconnected', NULL, '₹ 1.2 Cr', 1.2, '2025-08-11', '2026-01-29'),
  ('23', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Karan Nair LLP', '31LQMGT4662F1ZY', 'LQMGT4662F', '', '9006267899', 'karannairllp@company.com', '116, FC Road, Durgapur, West Bengal', ARRAY['audit','gst','roc','tds']::text[], 'active', '2026-10-18', 3, 'connected', NULL, '₹ 4.1 Cr', 4.1, '2025-11-12', '2026-05-26'),
  ('24', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Pradeep Pillai Services', '06GUYKY5432U1ZX', 'GUYKY5432U', '', '9697338542', 'pradeeppillaise@outlook.com', '16, Ashok Nagar, Siliguri, West Bengal', ARRAY['tds']::text[], 'active', '2026-08-27', 0, 'connected', NULL, '₹ 0.8 Cr', 0.8, '2025-10-15', '2026-05-24'),
  ('25', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Pradeep Naidu Services', '29LTKMY8394M1ZU', 'LTKMY8394M', '', '9314059604', 'pradeepnaiduser@gmail.com', '94, Andheri, Asansol, West Bengal', ARRAY['audit','tds']::text[], 'active', '2026-12-05', 1, 'disconnected', NULL, '₹ 22 Cr', 22.0, '2024-04-06', '2026-05-26'),
  ('26', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Alok Chauhan Trading Co', '22HPWGE4732E1ZL', 'HPWGE4732E', '', '9566510510', 'alokchauhantrad@company.com', '52, Porur, Ahmedabad, Gujarat', ARRAY['audit','itr','tds']::text[], 'active', '2026-07-12', 2, 'connected', NULL, '₹ 1.2 Cr', 1.2, '2025-07-29', '2026-04-11'),
  ('27', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sanjay Reddy & Sons', '04LCHBW3266C1ZX', 'LCHBW3266C', '', '9399039929', 'sanjayreddysons@company.com', '25, Nehru Place, Surat, Gujarat', ARRAY['audit','itr','roc','tds']::text[], 'active', '2026-09-26', 2, 'connected', NULL, '₹ 9.2 Cr', 9.2, '2025-08-16', '2026-03-01'),
  ('28', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Nidhi Naidu & Sons', '35VMKVY2557D1ZZ', 'VMKVY2557D', '', '9078950184', 'nidhinaidusons@gmail.com', '64, Malad, Vadodara, Gujarat', ARRAY['audit','itr','roc']::text[], 'active', '2026-07-06', 1, 'disconnected', NULL, '₹ 7.2 Cr', 7.2, '2025-12-28', '2026-03-20'),
  ('29', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rekha Malhotra Trading Co', '12QYRUF7153X1ZH', 'QYRUF7153X', '', '9378329882', 'rekhamalhotratr@yahoo.in', '28, Banjara Hills, Rajkot, Gujarat', ARRAY['gst','roc','tds']::text[], 'active', '2026-08-11', 2, 'connected', NULL, '₹ 0.8 Cr', 0.8, '2025-02-27', '2026-05-18'),
  ('30', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Nidhi Jain LLP', '08WUBMT1812G1ZX', 'WUBMT1812G', '', '9946872528', 'nidhijainllp@yahoo.in', '77, Commercial Street, Bhavnagar, Gujarat', ARRAY['audit','gst','itr']::text[], 'active', '2026-06-25', 3, 'disconnected', NULL, '₹ 1.5 Cr', 1.5, '2024-06-26', '2026-06-16'),
  ('31', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Bhavna Pillai Trading Co', '17UHBRA4252M1ZV', 'UHBRA4252M', '', '9059113375', 'bhavnapillaitra@gmail.com', '107, Saket, Jaipur, Rajasthan', ARRAY['audit']::text[], 'active', '2026-09-16', 2, 'connected', NULL, '₹ 22 Cr', 22.0, '2025-09-11', '2026-04-26'),
  ('32', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Dinesh Iyer Industries', '33XYCEW3206N1ZK', 'XYCEW3206N', '', '9615667572', 'dineshiyerindus@gmail.com', '113, Dadar, Jodhpur, Rajasthan', ARRAY['audit','tds']::text[], 'active', '2026-06-05', 0, 'connected', NULL, '₹ 45.5 Cr', 45.5, '2025-04-07', '2026-02-22'),
  ('33', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Ritu Nair Consultants', '15NPHZP5010Z1ZV', 'NPHZP5010Z', '', '9015114136', 'ritunairconsult@gmail.com', '37, Velachery, Udaipur, Rajasthan', ARRAY['itr','roc','tds']::text[], 'active', '2026-10-11', 1, 'disconnected', NULL, '₹ 3.4 Cr', 3.4, '2025-10-26', '2026-01-11'),
  ('34', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rashmi Das Services', '14XTWVY5587S1ZZ', 'XTWVY5587S', '', '9946477257', 'rashmidasservic@outlook.com', '109, MI Road, Kota, Rajasthan', ARRAY['gst','itr','roc']::text[], 'active', '2026-08-24', 4, 'connected', NULL, '₹ 8.5 Cr', 8.5, '2024-09-11', '2026-04-17'),
  ('35', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Megha Yadav & Co.', '07BMKBM2963K1ZY', 'BMKBM2963K', '', '9798318781', 'meghayadavco@company.com', '15, Connaught Place, Bikaner, Rajasthan', ARRAY['gst','roc','tds']::text[], 'active', '2026-06-09', 0, 'connected', NULL, '₹ 2.1 Cr', 2.1, '2024-07-06', '2026-06-12'),
  ('36', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sandeep Reddy & Co.', '14GRCBL9044Q1ZZ', 'GRCBL9044Q', '', '9718923509', 'sandeepreddyco@company.com', '103, Bandra, Lucknow, Uttar Pradesh', ARRAY['itr','roc','tds']::text[], 'active', '2026-07-07', 4, 'connected', NULL, '₹ 1.2 Cr', 1.2, '2025-07-11', '2026-04-17'),
  ('37', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sudhir Mehta & Sons', '31ECQAT1638R1ZD', 'ECQAT1638R', '', '9507076126', 'sudhirmehtasons@gmail.com', '30, Andheri, Kanpur, Uttar Pradesh', ARRAY['gst','tds']::text[], 'active', '2026-06-10', 0, 'connected', NULL, '₹ 2.5 Cr', 2.5, '2025-08-14', '2026-02-09'),
  ('38', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Bhavna Thakur Distributors', '15UGXSG9333W1ZA', 'UGXSG9333W', '', '9575568425', 'bhavnathakurdis@yahoo.in', '72, Residency Road, Agra, Uttar Pradesh', ARRAY['gst','roc']::text[], 'active', '2026-06-05', 1, 'disconnected', NULL, '₹ 12.4 Cr', 12.4, '2025-11-09', '2026-01-12'),
  ('39', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Alok Kapoor Industries', '18LCWAU3051G1ZS', 'LCWAU3051G', '', '9344596763', 'alokkapoorindus@company.com', '20, Lajpat Nagar, Varanasi, Uttar Pradesh', ARRAY['audit','gst','itr']::text[], 'active', '2026-08-08', 1, 'connected', NULL, '₹ 15.2 Cr', 15.2, '2024-01-27', '2026-02-25'),
  ('40', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Naresh Bhatia Agencies', '25QKNTS9723R1ZM', 'QKNTS9723R', '', '9721609794', 'nareshbhatiaage@company.com', '7, Anna Nagar, Meerut, Uttar Pradesh', ARRAY['itr']::text[], 'active', '2026-06-21', 3, 'disconnected', NULL, '₹ 22 Cr', 22.0, '2024-11-14', '2026-01-19'),
  ('41', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Madhu Joshi Agencies', '23MQYUD5964C1ZN', 'MQYUD5964C', '', '9093211821', 'madhujoshiagenc@gmail.com', '76, HSR Layout, Indore, Madhya Pradesh', ARRAY['gst','itr']::text[], 'active', '2026-08-06', 1, 'disconnected', NULL, '₹ 9.2 Cr', 9.2, '2024-10-30', '2026-01-17'),
  ('42', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Seema Malhotra Corp', '13TKYRQ6308B1ZP', 'TKYRQ6308B', '', '9199221717', 'seemamalhotraco@outlook.com', '15, Whitefield, Bhopal, Madhya Pradesh', ARRAY['audit','gst','itr','tds']::text[], 'active', '2026-11-04', 1, 'connected', NULL, '₹ 12.4 Cr', 12.4, '2024-06-23', '2026-05-08'),
  ('43', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sanjay Pillai Consultants', '13EEUDN6729X1ZY', 'EEUDN6729X', '', '9269806025', 'sanjaypillaicon@gmail.com', '73, Velachery, Jabalpur, Madhya Pradesh', ARRAY['audit','roc']::text[], 'active', '2026-12-20', 0, 'connected', NULL, '₹ 15.2 Cr', 15.2, '2025-07-03', '2026-03-15'),
  ('44', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit Banerjee Solutions', '14DANXT2084V1ZY', 'DANXT2084V', '', '9361186641', 'amitbanerjeesol@yahoo.in', '78, Nehru Place, Gwalior, Madhya Pradesh', ARRAY['roc']::text[], 'active', '2026-10-10', 3, 'disconnected', NULL, '₹ 1.5 Cr', 1.5, '2025-03-19', '2026-01-08'),
  ('45', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Nitin Bhatia Trading Co', '21ZBKEU8751R1ZL', 'ZBKEU8751R', '', '9630450923', 'nitinbhatiatrad@yahoo.in', '119, Brigade Road, Ujjain, Madhya Pradesh', ARRAY['audit']::text[], 'active', '2026-06-10', 0, 'connected', NULL, '₹ 8.5 Cr', 8.5, '2024-11-12', '2026-02-18'),
  ('46', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Dinesh Nair Pvt Ltd', '05GAFDM1704N1ZG', 'GAFDM1704N', '', '9131558002', 'dineshnairpvtlt@company.com', '78, Marine Drive, Patna, Bihar', ARRAY['gst','tds']::text[], 'active', '2026-06-16', 4, 'connected', NULL, '₹ 22 Cr', 22.0, '2024-12-19', '2026-01-12'),
  ('47', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Madhu Mehta Associates', '34FKZSU7161R1ZP', 'FKZSU7161R', '', '9551089652', 'madhumehtaassoc@company.com', '22, BTM Layout, Gaya, Bihar', ARRAY['gst']::text[], 'active', '2026-10-13', 4, 'disconnected', NULL, '₹ 45.5 Cr', 45.5, '2024-01-22', '2026-04-29'),
  ('48', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Mahesh Iyer & Sons', '22AQEGF1025X1ZV', 'AQEGF1025X', '', '9635718838', 'maheshiyersons@outlook.com', '53, Anna Nagar, Bhagalpur, Bihar', ARRAY['gst','tds']::text[], 'active', '2026-12-24', 4, 'connected', NULL, '₹ 5.6 Cr', 5.6, '2024-08-18', '2026-03-18'),
  ('49', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Shweta Bhatia Industries', '11EGDMU4882V1ZS', 'EGDMU4882V', '', '9923843959', 'shwetabhatiaind@company.com', '85, Brigade Road, Muzaffarpur, Bihar', ARRAY['gst','tds']::text[], 'active', '2026-11-06', 4, 'connected', NULL, '₹ 15.2 Cr', 15.2, '2025-01-14', '2026-02-24'),
  ('50', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Shweta Mishra & Sons', '24CDUVB6004G1ZF', 'CDUVB6004G', '', '9790100763', 'shwetamishrason@yahoo.in', '23, Marine Drive, Munger, Bihar', ARRAY['tds']::text[], 'active', '2026-08-21', 1, 'connected', NULL, '₹ 11 Cr', 11.0, '2025-03-02', '2026-04-21'),
  ('teu51slos', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rohit', '1234567890', '34567890', '', '9876543210', 'rhoit@gmail.com', NULL, '{}'::text[], 'active', NULL, 0, 'disconnected', NULL, '₹ 5.0 Cr', 5.0, '2026-06-26T09:13:47.611Z', '2026-06-26T09:13:47.611Z'),
  ('d2lcpgijd', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rohit', '1234567890', '34567890', '', '9876543210', 'rhoit@gmail.com', 'bye', ARRAY['gst']::text[], 'active', NULL, 0, 'connected', NULL, '₹ 5.0 Cr', 5.0, '2026-06-26T09:55:07.337Z', '2026-06-26T09:55:07.337Z'),
  ('qq5ulb2b1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rohit', '36QLPHE6405R1ZT', 'QLPHE6405R', '', '9876543210', 'rhoit@gmail.com', '123,main street,vadodara', ARRAY['itr']::text[], 'active', NULL, 0, 'connected', NULL, '₹ 18.5 Cr', 18.5, '2026-06-30T21:02:49.116Z', '2026-06-30T21:02:49.116Z'),
  ('ja69q0otn', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rohit Malhotra & Sons', '123455', '3455', '', '9569403918', 'rohitmalhotraso@gmail.com', '123,main street, vadodara', ARRAY['audit','gst','roc']::text[], 'active', NULL, 0, 'connected', NULL, '₹ 5.6 Cr', 5.6, '2026-06-30T21:25:13.197Z', '2026-06-30T21:25:13.197Z'),
  ('9elpbuv5m', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rohit Malhotra & Sons', '123455', '3455', '', '9569403918', 'rohitmalhotraso@gmail.com', '123,main street, vadodara', ARRAY['audit','gst','itr','roc','tds']::text[], 'active', NULL, 0, 'connected', NULL, '₹ 5.6 Cr', 5.6, '2026-07-01T08:26:58.177Z', '2026-07-01T08:26:58.177Z'),
  ('nrq230999', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'raj', '123455', '3455', '', '9569403918', 'rohitmalhotraso@gmail.com', '123,main street, vadodara', ARRAY['audit','gst','itr','roc']::text[], 'active', NULL, 0, 'connected', NULL, '₹ 5.6 Cr', 5.6, '2026-07-01T11:09:17.577Z', '2026-07-01T11:09:17.577Z'),
  ('rf7hak7lo', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'raj', '123455', '3455', '', '9569403918', 'rohitmalhotraso@gmail.com', '123,main street, vadodara', ARRAY['audit']::text[], 'active', NULL, 0, 'disconnected', NULL, '₹ 5.6 Cr', 5.6, '2026-07-01T12:04:21.623Z', '2026-07-01T12:04:21.623Z'),
  ('wz98cleg4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'chaitanya', '123455', '3455', '', '9569403918', 'rohitmalhotraso@gmail.com', '123,main street, vadodara', ARRAY['roc']::text[], 'active', NULL, 0, 'disconnected', NULL, '₹ 22 Cr', 22.0, '2026-07-01T21:17:12.090Z', '2026-07-01T21:17:48.033Z'),
  ('7eu21esyz', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'chaitanya', '36QLPHE6405R1ZT', 'QLPHE6405R', '', '9569403918', 'rohitmalhotraso@gmail.com', '123,main street, vadodara', ARRAY['audit','gst','itr']::text[], 'active', NULL, 0, 'connected', NULL, '₹ 5.6 Cr', 5.6, '2026-07-02T09:24:55.616Z', '2026-07-02T09:24:55.616Z');
