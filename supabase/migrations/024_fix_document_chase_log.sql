-- 024_fix_document_chase_log.sql
-- Drop old document_chase_log (wrong schema from 014) and recreate with correct schema
-- App writes: { id, document_id, action, timestamp, channel, message, response }
-- OLD schema matches what the app actually uses (DocumentsPage.jsx:54-62)

DROP TABLE IF EXISTS document_chase_log CASCADE;

CREATE TABLE document_chase_log (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL,
  action TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  channel TEXT NOT NULL,
  message TEXT,
  response TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_doc_chase_doc_id ON document_chase_log(document_id);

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
  (id, owner_id, document_id, action, timestamp, channel, message, response, created_at, updated_at)
VALUES
  ('dcl1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd1', 'Document Received', '2026-06-30T20:36:06.342Z', 'Dashboard', 'Document marked as received and processed successfully.', 'Success', now(), now()),
  ('dcl2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd2', 'Document Received', '2026-07-02T09:31:06.027Z', 'Dashboard', 'Document marked as received and processed successfully.', 'Success', now(), now()),
  ('dcl3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd3', 'whatsapp_chase', '2026-07-01T21:20:07.729Z', 'WhatsApp', 'Hi Rashmi, hope you''re doing well! Just a gentle reminder that we''re still awaiting the Bank Statement for Q1 FY26-27 to proceed with your filing. Would appreciate if you could share it at your earliest convenience - please let me know if you need any assistance.', '', now(), now()),
  ('dcl4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd4', 'Document Received', '2026-06-27T11:24:15.152Z', 'Dashboard', 'Document marked as received and processed successfully.', 'Success', now(), now()),
  ('dcl5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd5', 'Document Received', '2026-06-27T11:25:29.876Z', 'Dashboard', 'Document marked as received and processed successfully.', 'Success', now(), now()),
  ('dcl6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd6', 'whatsapp_chase', '2026-06-30T20:32:19.217Z', 'WhatsApp', 'Hi Vivek, hope you''re doing well! Just a gentle reminder that we''re still awaiting the Salary Register for May 2026 from your end. Would really appreciate if you could share it at your earliest convenience so we can proceed with the work. Thanks!', '', now(), now()),
  ('dcl7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd7', 'escalated_to_partner', '2026-06-22T12:30:00Z', 'Phone', 'Gentle reminder to share documents', 'ok will share', now(), now()),
  ('dcl8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd8', 'escalated_to_partner', '2026-06-13T11:30:00Z', 'Phone', 'Follow-up on pending documents', 'no response', now(), now()),
  ('dcl9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd9', 'Document Received', '2026-06-30T20:32:13.039Z', 'Dashboard', 'Document marked as received and processed successfully.', 'Success', now(), now()),
  ('dcl10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd10', 'whatsapp_sent', '2026-06-16T10:30:00Z', 'WhatsApp', 'Follow-up on pending documents', 'will send by evening', now(), now()),
  ('dcl11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd11', 'whatsapp_failed', '2026-06-13T09:30:00Z', 'WhatsApp', 'Documents still awaited', 'will send by evening', now(), now()),
  ('dcl12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd12', 'call_made', '2026-06-19T11:30:00Z', 'Phone', 'Documents still awaited', '', now(), now()),
  ('dcl13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd13', 'email_sent', '2026-07-02T09:45:00Z', 'Email', 'Reminder to upload pending documents', 'will upload today', now(), now()),
  ('dcl14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd14', 'whatsapp_failed', '2026-06-19T08:30:00Z', 'WhatsApp', 'Gentle reminder to share documents', 'will send by evening', now(), now()),
  ('dcl15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd15', 'reminder', '2026-06-22T02:30:00Z', 'Phone', 'Friendly nudge to upload files', '', now(), now()),
  ('dcl16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd16', 'whatsapp_sent', '2026-06-14T03:30:00Z', 'WhatsApp', 'Documents still awaited', 'checking with accountant', now(), now()),
  ('dcl17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd17', 'email_sent', '2026-06-23T03:30:00Z', 'Email', 'Friendly nudge to upload files', 'on it', now(), now()),
  ('dcl18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd18', 'call_made', '2026-06-07T10:30:00Z', 'Phone', 'Follow-up on pending documents', '', now(), now()),
  ('dcl19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd19', 'call_made', '2026-06-17T12:30:00Z', 'Phone', 'Follow-up on pending documents', '', now(), now()),
  ('dcl20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'd20', 'email_sent', '2026-06-18T08:30:00Z', 'Email', 'Documents still awaited', 'ok will share', now(), now());
