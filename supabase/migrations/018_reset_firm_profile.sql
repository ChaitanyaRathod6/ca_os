-- 018_reset_firm_profile.sql
-- Drop old firm_profile table and recreate with data from Google Sheets export
-- App does NOT consume this table (app uses firm_settings with UNIQUE owner_id)
-- Stored as supplementary reference data

DROP TABLE IF EXISTS firm_profile CASCADE;

CREATE TABLE firm_profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  firm_name TEXT NOT NULL,
  partner_phone TEXT,
  partner_email TEXT,
  address TEXT,
  gstin TEXT,
  firm_pan TEXT,
  bank_name TEXT,
  bank_account TEXT,
  bank_ifsc TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE firm_profile ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_firm_profile" ON firm_profile
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_firm_profile" ON firm_profile
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_firm_profile" ON firm_profile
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

ALTER TABLE firm_profile REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE firm_profile;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_firm_profile BEFORE UPDATE ON firm_profile FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO firm_profile
  (id, owner_id, firm_name, partner_phone, partner_email, address, gstin, firm_pan, bank_name, bank_account, bank_ifsc, created_at, updated_at)
VALUES
  ('c3bedfd3-7e1a-4784-a07f-7d4ba5388c71'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'CA Practice', '9876543210', 'partner@gmail.com', '123, Main Street, Vadodara', '123455', 'ABC13242', 'ICICI BANK', '1234567890', 'HDFC121324', now(), now()),
  ('e04a88ef-1f49-482a-9ca3-ffac3956a7cd'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Shah & Co, Chartered Accountants', '9820123365', 'info@shahca.com', '45, Nariman Point, Mittal Court, Mumbai - 400021', '27AABCS5678R2Z9', 'ABCPS5678R', 'ICICI Bank', '23456789012345', 'ICIC0002345', now(), now()),
  ('e6d4a644-b7b0-4eea-9052-429c96c805ac'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Agarwal & Agarwal', '9811122243', 'admin@agarwalca.com', '101, Connaught Place, New Delhi - 110001', '07AAECA8901P3Q1', 'AAECA8901P', 'State Bank of India', '34567890123456', 'SBIN0003456', now(), now()),
  ('3fae6482-73de-4571-8460-92c6857885b3'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Mehta & Sons, CAs', '9998877574', 'partner@mehtaca.com', '78, CG Road, Ellisbridge, Ahmedabad - 380006', '24AADCM2345Q6Z8', 'AADCM2345Q', 'Axis Bank', '45678901234567', 'UTIB0004567', now(), now()),
  ('5d9d8976-f5d6-4553-a4f1-c124b9c7202c'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Patel & Patel Associates', '9925012254', 'hello@patelca.com', '12, Ashram Road, Navrangpura, Ahmedabad - 380009', '24AADCP6789R1Z3', 'AADCP6789R', 'Bank of Baroda', '56789012345678', 'BARB0005678', now(), now()),
  ('bcd3e971-72ca-4ab3-84e7-b055bdf62330'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Desai Chartered Accountants', '9824011132', 'office@desaica.com', '56, Fatehgunj, Vadodara - 390002', '24AAECD9012P4Q5', 'AAECD9012P', 'Kotak Mahindra Bank', '67890123456789', 'KKBK0006789', now(), now()),
  ('d02140ac-c9dd-45bd-8c8a-f242f1356c80'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Iyer & Iyer', '9845012254', 'contact@iyerca.com', '23, MG Road, Ernakulam, Kochi - 682011', '32AAECI3456Q7Z8', 'AAECI3456Q', 'Federal Bank', '78901234567890', 'FDRL0007890', now(), now()),
  ('eb67c8f0-a2b2-4caa-a488-902ef69f2d98'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Nair & Associates', '9846123365', 'mail@nairca.com', '89, Palayam, Thiruvananthapuram - 695001', '32AADCN7890R1Z2', 'AADCN7890R', 'South Indian Bank', '89012345678901', 'SIBL0008901', now(), now()),
  ('9a31c1f1-e010-4fdd-8437-eb1c222e8745'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sen & Dasgupta', '9830012254', 'info@sendgca.com', '34, Park Street, Kolkata - 700016', '19AAECS2345P6Q7', 'AAECS2345P', 'Punjab National Bank', '90123456789012', 'PUNB0009012', now(), now()),
  ('3b6ac0bd-92a2-4e66-a39b-45a46a78d583'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Banerjee & Mukherjee', '9831123365', 'admin@banerjeeca.com', '67, Salt Lake, Sector V, Kolkata - 700091', '19AADCB5678R8Z9', 'AADCB5678R', 'Canara Bank', '1234567890123', 'CNRB0000123', now(), now()),
  ('13e95ff2-68ad-4252-a2d8-18706cdfa6c0'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Joshi & Kulkarni', '9822012254', 'contact@joshica.com', '90, FC Road, Deccan, Pune - 411004', '27AADCJ8901P1Z2', 'AADCJ8901P', 'Bank of Maharashtra', '12345098765432', 'MAHB0001234', now(), now()),
  ('d77a0de0-a4b1-4e27-b250-2bac5c56ee10'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Patil & Patil, CAs', '9890012254', 'office@patilca.com', '11, Tilak Road, Sadashiv Peth, Pune - 411030', '27AADCP3456Q3Z4', 'AADCP3456Q', 'Union Bank of India', '23456109876543', 'UBIN0005678', now(), now()),
  ('f802e5c6-fcbd-4979-b29d-33b866e5c08b'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Joshi & Associates', '9879012254', 'hello@joshiaso.com', '55, MG Road, Indore - 452001', '23AADCJ6789R4Q5', 'AADCJ6789R', 'IDBI Bank', '34567210987654', 'IBKL0003456', now(), now()),
  ('69d69e2e-c65d-44bf-95e4-0c0756e3ce51'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sharma & Sharma', '9878012254', 'admin@sharmaca.com', '78, MI Road, Jaipur - 302001', '08AAECS9012P5Q6', 'AAECS9012P', 'State Bank of India', '45678321098765', 'SBIN0004567', now(), now()),
  ('f5c648c9-d7d3-4bb0-821c-e99035bcabb8'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rathore & Associates', '9829012254', 'info@rathoreca.com', '23, Sardar Patel Marg, Jodhpur - 342001', '08AADCR2345Q6Z7', 'AADCR2345Q', 'RBL Bank', '56789432109876', 'RATN0005678', now(), now()),
  ('98e32f0c-9d91-448a-a217-24cbe700a52a'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Reddy & Reddy', '9848012254', 'partner@reddyca.com', '45, Banjara Hills, Hyderabad - 500034', '36AADCR5678R7Z8', 'AADCR5678R', 'HDFC Bank', '67890543210987', 'HDFC0006789', now(), now()),
  ('bf1b96e9-99f2-4d9e-b80b-d63f44d85e18'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rao & Rao Associates', '9849123365', 'office@raoca.com', '67, Jubilee Hills, Hyderabad - 500033', '36AADCR8901P8Q9', 'AADCR8901P', 'ICICI Bank', '78901654321098', 'ICIC0007890', now(), now()),
  ('fd086f48-ea3f-47eb-9b0a-4aacda5416cc'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Menon & Menon', '9895012254', 'info@menonca.com', '89, MG Road, Bangalore - 560001', '29AAECM1234Q9Z0', 'AAECM1234Q', 'Axis Bank', '89012765432109', 'UTIB0008901', now(), now()),
  ('cccad3b0-2d1c-4d95-be3a-a4f69f2dc1f7'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Shetty & Shetty', '9880012254', 'admin@shettca.com', '12, Koramangala, Bangalore - 560034', '29AADCS4567R0Z1', 'AADCS4567R', 'Kotak Mahindra Bank', '90123876543210', 'KKBK0009012', now(), now()),
  ('5a1bfab9-23b0-493a-b63c-baf5af4b9dd9'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Hegde & Associates', '9900012254', 'mail@hegdeca.com', '34, Malleswaram, Bangalore - 560003', '29AADCH7890P1Q2', 'AADCH7890P', 'Federal Bank', '1234987654321', 'FDRL0000123', now(), now()),
  ('0e77e965-598c-4f54-b51b-d1ef7310d1a9'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Nair & Pillai', '9947012254', 'contact@nairpca.com', '56, Marine Drive, Kochi - 682031', '32AADCN1234Q2Z3', 'AADCN1234Q', 'Canara Bank', '12345098761234', 'CNRB0001234', now(), now()),
  ('69761fa2-30e1-46df-abf0-45f26574c9d9'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Singh & Singh', '9810012254', 'office@singhca.com', '78, Sector 17, Chandigarh - 160017', '04AAECS4567P3Q4', 'AAECS4567P', 'Punjab National Bank', '23456109872345', 'PUNB0002345', now(), now()),
  ('11321678-7656-4d11-af99-4c7440025587'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Khanna & Khanna', '9811122909', 'info@khannaca.com', '90, Mall Road, Ludhiana - 141001', '03AADCK7890R4Q5', 'AADCK7890R', 'State Bank of India', '34567210983456', 'SBIN0003456', now(), now()),
  ('5c43e486-60bc-4aaf-8cf0-43c7b5b6ea39'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Ghosh & Associates', '9832012254', 'admin@ghoshca.com', '12, Gariahat, Kolkata - 700029', '19AADCG1234Q5Z6', 'AADCG1234Q', 'United Bank of India', '45678321094567', 'UTBI0004567', now(), now()),
  ('25a38d29-80d0-4ea3-a113-06c061fee26b'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Dutta & Roy', '9833123365', 'partner@duttaca.com', '34, Salt Lake, Sector 1, Kolkata - 700064', '19AADCD5678R6Z7', 'AADCD5678R', 'Allahabad Bank', '56789432105678', 'ALLA0005678', now(), now()),
  ('d683e5d8-7245-43c9-8b03-cd748bddc870'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Thomas & Kuruvilla', '9847012254', 'info@thomasca.com', '11, MG Road, Trivandrum - 695001', '32AADCT8901P7Q8', 'AADCT8901P', 'Dhanlaxmi Bank', '67890543216789', 'DLXB0006789', now(), now()),
  ('543a968f-0848-4aa7-aa36-b757f2fdf80e'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Zachariah & Sons', '9848123365', 'mail@zachca.com', '22, Kottayam, Kerala - 686001', '32AADCZ1234Q8Z9', 'AADCZ1234Q', 'CSB Bank', '78901654327890', 'CSBK0007890', now(), now()),
  ('a36dce3a-0f4a-428c-a1bb-6b081bc779f5'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Pandey & Pandey', '9935012254', 'office@pandeyca.com', '33, Hazratganj, Lucknow - 226001', '09AADCP4567R9Z0', 'AADCP4567R', 'Bank of Baroda', '89012765438901', 'BARB0008901', now(), now()),
  ('6673f588-db2d-4669-8823-6630ca3c87b5'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Tiwari & Associates', '9936123365', 'contact@tiwarica.com', '44, Civil Lines, Kanpur - 208001', '09AADCT7890P0Q1', 'AADCT7890P', 'IDBI Bank', '90123876549012', 'IBKL0009012', now(), now()),
  ('62c614c9-8403-4c54-bda1-254088dd465f'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Verma & Verma', '9892012254', 'admin@vermaca.com', '55, Hazratganj, Lucknow - 226001', '09AADCV1234Q1Z2', 'AADCV1234Q', 'HDFC Bank', '1234987650123', 'HDFC0000123', now(), now()),
  ('0c391a60-93ba-4b1f-b46b-fa39805e67b4'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Kishore & Associates', '9848011910', 'info@kishoreca.com', '101, Ameerpet, Hyderabad - 500016', '36AADCK4567R2Z3', 'AADCK4567R', 'ICICI Bank', '12345098762345', 'ICIC0001234', now(), now()),
  ('77df4a95-1d87-4972-aa76-f129a8e24837'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Raghavan & Raghavan', '9845123365', 'mail@raghavca.com', '202, T Nagar, Chennai - 600017', '33AADCR7890P3Q4', 'AADCR7890P', 'Indian Bank', '23456109873456', 'IDIB0002345', now(), now()),
  ('999a68f3-7a9e-41b9-bf4b-b15ab8088815'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Krishnan & Co', '9884012254', 'partner@krishnca.com', '303, Anna Salai, Chennai - 600002', '33AADCK1234Q4Z5', 'AADCK1234Q', 'City Union Bank', '34567210984567', 'CIUB0003456', now(), now()),
  ('2619dffe-6ae2-412d-9219-27459b63544b'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Swaminathan & Associates', '9885123365', 'office@swamica.com', '404, Mylapore, Chennai - 600004', '33AADCS4567R5Z6', 'AADCS4567R', 'Karur Vysya Bank', '45678321095678', 'KVBL0004567', now(), now()),
  ('97713f18-a469-4125-8b9f-384acf9880e8'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Bhatt & Shah', '9825123365', 'info@bhattca.com', '505, C G Road, Ahmedabad - 380009', '24AADCB7890P6Q7', 'AADCB7890P', 'Yes Bank', '56789432106789', 'YESB0005678', now(), now()),
  ('93c05d84-d5f7-4985-b1a9-507368810c38'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Mistry & Mistry', '9826234476', 'admin@mistryca.com', '606, Race Course, Vadodara - 390007', '24AADCM1234Q7Z8', 'AADCM1234Q', 'IDFC First Bank', '67890543217890', 'IDFB0006789', now(), now()),
  ('29c521b6-50f7-4c24-bb70-325adcb89649'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Saboo & Associates', '9879011910', 'mail@sabooca.com', '12, Sitabuldi, Nagpur - 440012', '27AADCS4567R8Z9', 'AADCS4567R', 'Bank of Maharashtra', '78901654328901', 'MAHB0007890', now(), now()),
  ('e2beebb7-6be4-4b1a-8374-be6529b54f65'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Kulkarni & Co', '9890123365', 'office@kulkca.com', '34, JM Road, Pune - 411005', '27AADCK7890P9Q0', 'AADCK7890P', 'HDFC Bank', '89012765439012', 'HDFC0008901', now(), now()),
  ('baaf68b7-b494-4561-8ea5-a9b19a31b7f7'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Choudhury & Co', '9861012254', 'contact@choudca.com', '15, GS Road, Guwahati - 781005', '18AADCC1234Q0Z1', 'AADCC1234Q', 'State Bank of India', '90123876540123', 'SBIN0009012', now(), now()),
  ('3a7fa2cb-a04f-40e1-a378-888271d7345b'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Saikia & Associates', '9862123365', 'info@saikiaca.com', '25, Panbazar, Guwahati - 781001', '18AADCS4567R1Z2', 'AADCS4567R', 'Axis Bank', '1234987651234', 'UTIB0000123', now(), now()),
  ('8c4cd3b9-3c5f-4166-a794-f14e9576532e'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Mohanty & Mohanty', '9937012254', 'admin@mohantca.com', '35, Cuttack Road, Bhubaneswar - 751006', '21AADCM7890P2Q3', 'AADCM7890P', 'Punjab National Bank', '12345098763456', 'PUNB0001234', now(), now()),
  ('dc45e17e-7be7-4836-82bb-7a1985fab22d'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Das & Associates', '9938123365', 'office@dasassoca.com', '45, Puri Road, Bhubaneswar - 751001', '21AADCD1234Q3Z4', 'AADCD1234Q', 'UCO Bank', '23456109874567', 'UCBA0002345', now(), now()),
  ('5c78d104-9659-4ae8-bf45-24fe81b7934f'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sinha & Sinha', '9831012254', 'mail@sinhaca.com', '55, Fraser Road, Patna - 800001', '10AADCS4567R4Z5', 'AADCS4567R', 'Allahabad Bank', '34567210985678', 'ALLA0003456', now(), now()),
  ('c3995870-079b-4b47-96eb-90192fbc2f8a'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Jalan & Jalan', '9832134476', 'partner@jalanca.com', '65, Exhibition Road, Patna - 800001', '10AADCJ7890P5Q6', 'AADCJ7890P', 'Central Bank of India', '45678321096789', 'CBIN0004567', now(), now()),
  ('073bbe6d-d328-4dbb-bcac-79b3b9d765b5'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Bajaj & Bajaj', '9893123365', 'info@bajajca.com', '75, G E Road, Raipur - 492001', '22AADCB1234Q6Z7', 'AADCB1234Q', 'Indian Overseas Bank', '56789432107890', 'IOBA0005678', now(), now()),
  ('b4c3c957-ccbc-4590-9583-f71bdeb4759b'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Shukla & Associates', '9894234476', 'admin@shuklaca.com', '85, VIP Road, Raipur - 492001', '22AADCS4567R7Z8', 'AADCS4567R', 'Bank of India', '67890543218901', 'BKID0006789', now(), now()),
  ('10439ed0-2677-439d-aa26-cc2578a56e93'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Lal & Lal', '9895512254', 'office@lallalca.com', '95, Boring Road, Patna - 800001', '10AADCL7890P8Q9', 'AADCL7890P', 'HDFC Bank', '78901654329012', 'HDFC0007890', now(), now()),
  ('8ec03494-0dc9-417a-9deb-f4711c2577d9'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Singhal & Singhal', '9896678810', 'contact@singhalca.com', '105, Kavi Nagar, Ghaziabad - 201002', '09AADCS1234Q9Z0', 'AADCS1234Q', 'ICICI Bank', '89012765430123', 'ICIC0008901', now(), now()),
  ('4b9e0030-6c9b-4aad-9d0c-bcaafb8f4476'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Goel & Goel', '9897788921', 'mail@goelca.com', '115, Raj Nagar, Ghaziabad - 201001', '09AADCG4567R0Z1', 'AADCG4567R', 'Kotak Mahindra Bank', '90123876541234', 'KKBK0009012', now(), now()),
  ('b42e4215-a387-4181-a42e-af561462608e'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Thakkar & Thakkar', '9920112142', 'partner@thakkrca.com', '125, SG Highway, Ahmedabad - 380054', '24AADCT7890P1Q2', 'AADCT7890P', 'Yes Bank', '1234987652345', 'YESB0000123', now(), now());
