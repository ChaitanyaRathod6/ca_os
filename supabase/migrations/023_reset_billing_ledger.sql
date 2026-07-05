-- 023_reset_billing_ledger.sql
-- Drop old billing_ledger table and recreate with data from Google Sheets export
-- App uses billingLedger store, FK_NAME_RESOLVE on client_id -> client
-- client_id as integer in Google Sheet -> TEXT FK in app
-- amounts rounded to INTEGER (app schema uses INTEGER)

DROP TABLE IF EXISTS billing_ledger CASCADE;

CREATE TABLE billing_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  invoice_no TEXT,
  amount INTEGER DEFAULT 0,
  tax INTEGER DEFAULT 0,
  total INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',
  sent_date DATE,
  paid_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_billing_ledger_owner ON billing_ledger(owner_id);
CREATE INDEX idx_billing_ledger_client ON billing_ledger(client_id);
CREATE INDEX idx_billing_ledger_status ON billing_ledger(status);

ALTER TABLE billing_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_billing_ledger" ON billing_ledger
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_billing_ledger" ON billing_ledger
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_billing_ledger" ON billing_ledger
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

ALTER TABLE billing_ledger REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE billing_ledger;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_billing_ledger BEFORE UPDATE ON billing_ledger FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO billing_ledger
  (id, owner_id, client_id, month, invoice_no, amount, tax, total, status, sent_date, paid_date, created_at, updated_at)
VALUES
  ('583d578f-25d7-44cc-a101-58478cee4caa'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '6', '2026-05', 'BILL-2026-05-557', 22400, 4032, 26432, 'overdue', '2026-05-04', NULL, now(), now()),
  ('1ca9d754-b747-46ab-9aeb-23de7144eb3b'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '5', '2026-03', 'BILL-2026-03-214', 40149, 7227, 47376, 'paid', '2026-03-02', '2026-03-21', now(), now()),
  ('5fd29620-096a-4997-8d83-2ce2c3ddfdfe'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '7', '2026-05', 'BILL-2026-05-128', 12707, 2287, 14994, 'paid', '2026-05-01', '2026-05-14', now(), now()),
  ('91d70c1f-be2e-4aca-9c58-93e01c77d375'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '11', '2026-04', 'BILL-2026-04-685', 33748, 6075, 39823, 'overdue', '2026-04-04', NULL, now(), now()),
  ('337da8ca-e088-43ca-b42d-c32777c0432b'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '6', '2026-05', 'BILL-2026-05-788', 11184, 2013, 13197, 'pending', '2026-05-04', NULL, now(), now()),
  ('d3589496-be50-4623-9807-b16d2d5336e4'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '17', '2026-04', 'BILL-2026-04-497', 27726, 4991, 32717, 'overdue', '2026-03-31', NULL, now(), now()),
  ('fac82eb0-49e2-41ac-9770-8c94aae051ed'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '11', '2026-06', 'BILL-2026-06-409', 42745, 7694, 50439, 'overdue', '2026-06-01', NULL, now(), now()),
  ('2b443c55-5cfc-4a72-83e8-ee9034337f53'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', '2026-06', 'REN-s1-MQW30NSS', 60000, 0, 60000, 'pending', NULL, NULL, now(), now()),
  ('29d10d3c-fcf3-411e-89c4-2d1f2adead3c'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', '2026-06', 'REN-s1-MQW3XJ27', 720000, 0, 720000, 'pending', NULL, NULL, now(), now()),
  ('8f90607c-8057-4f9f-8275-039f0be25c57'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', '2026-06', 'REN-s1-MQW3Y2M6', 8640000, 0, 8640000, 'pending', NULL, NULL, now(), now()),
  ('dc08af11-4428-4488-a2c3-5cd1fb29033f'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '42', '2026-06', 'REN-s3-MQW3YBDD', 60000, 0, 60000, 'pending', NULL, NULL, now(), now()),
  ('c819a8a0-15ee-4245-8174-fcdce0458099'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '25', '2026-06', 'REN-s2-MQW3YSCO', 48000, 0, 48000, 'pending', NULL, NULL, now(), now()),
  ('b4e3d15c-b334-45b6-a90b-329ecf455ca9'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'June 2026', 'CA-20260629-4964', 118000, 18000, 118000, 'pending', NULL, NULL, now(), now()),
  ('ef15f793-10c1-432d-8752-08f9312985df'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'June 2026', 'CA-20260629-1473', 118000, 18000, 118000, 'pending', NULL, NULL, now(), now()),
  ('824d692c-1477-4518-aa7e-013553f8ea31'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'June 2026', 'CA-20260629-9628', 589999, 90000, 589999, 'pending', NULL, NULL, now(), now()),
  ('d944c21e-9c8e-4949-93c3-da2ee70fab34'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'June 2026', 'CA-20260629-1444', 118000, 18000, 118000, 'pending', NULL, NULL, now(), now()),
  ('3908e80b-1d05-4b96-8c26-de124a73665d'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'June 2026', 'CA-20260629-9951', 590000, 90000, 590000, 'pending', NULL, NULL, now(), now()),
  ('ce6898b9-4614-4c03-9537-f58efa8a5477'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'June 2026', 'CA-20260629-6858', 500000, 90000, 590000, 'pending', NULL, NULL, now(), now()),
  ('84418fea-14ce-4bd3-903c-7a2f8d9d950f'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'June 2026', 'CA-20260629-0906', 599999, 108000, 707999, 'pending', NULL, NULL, now(), now()),
  ('12d7df74-3ecf-4894-a184-870ef953e133'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'June 2026', 'CA-20260630-6877', 99999, 18000, 117999, 'pending', NULL, NULL, now(), now()),
  ('364d608a-1bb6-4576-9bc6-47263ba2a8a9'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'May 2026', 'CA-20260630-8027', 999999, 180000, 1179999, 'pending', NULL, NULL, now(), now()),
  ('4b857de9-bcf9-46c0-ba6e-b9c4d45f5f30'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'June 2026', 'CA-20260630-8815', 500000, 90000, 590000, 'pending', NULL, NULL, now(), now()),
  ('254aca1e-ef13-4d45-a2ff-871a01eb63dc'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'May 2026', 'CA-20260630-2308', 1199999, 216000, 1415999, 'pending', NULL, NULL, now(), now()),
  ('9fd89b53-b266-4634-818c-7cef03cf8c28'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'June 2026', 'CA-20260630-1292', 500000, 90000, 590000, 'pending', NULL, NULL, now(), now()),
  ('9983bb15-2024-482e-a94d-f57f1b901105'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'May 2026', 'CA-20260630-2655', 2300000, 414000, 2714000, 'pending', NULL, NULL, now(), now()),
  ('7ec12828-5d8b-46db-a641-f9a5ac30ef5a'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'May 2026', 'CA-20260630-8841', 2299997, 413999, 2713996, 'pending', NULL, NULL, now(), now()),
  ('3832926b-2daa-4878-b870-57fa2ef41715'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '14', '2026-06', 'REN-s5-MR17L1PN', 18000, 0, 18000, 'pending', NULL, NULL, now(), now()),
  ('721a31d0-ea8c-48cf-90e6-ee090aee0d41'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', '2026-07', 'REN-s26-MR1SWG4Q', 18000, 0, 18000, 'pending', NULL, NULL, now(), now()),
  ('4ea6de39-cd75-492b-b662-07ba5ff1088c'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'May 2026', 'CA-20260701-0720', 5000000, 900000, 5900000, 'pending', NULL, NULL, now(), now()),
  ('236b4742-c836-4bbd-98d3-4410a9532d75'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', '2026-07', 'REN-s1-MR3APKS8', 103680000, 0, 103680000, 'pending', NULL, NULL, now(), now()),
  ('266e87d5-9522-42b6-8e79-67c5a94a0d51'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', '2026-07', 'REN-s1-MR3AQKW8', 1244160000, 0, 1244160000, 'pending', NULL, NULL, now(), now()),
  ('edf9e03f-c7aa-4b30-816e-b7543095d9cc'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '40', '2026-07', 'REN-s6-MR3AS2E4', 60000, 0, 60000, 'pending', NULL, NULL, now(), now()),
  ('86993daa-e28a-4cfe-a1f3-cb56ed3c495e'::uuid, 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'May 2026', 'CA-20260702-4078', 5999999, 1080000, 7079999, 'pending', NULL, NULL, now(), now());
