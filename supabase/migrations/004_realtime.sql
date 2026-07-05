-- 004_realtime.sql
-- Enable Supabase Realtime for key transactional tables

ALTER TABLE compliance_items REPLICA IDENTITY FULL;
ALTER TABLE documents REPLICA IDENTITY FULL;
ALTER TABLE notices REPLICA IDENTITY FULL;
ALTER TABLE invoices REPLICA IDENTITY FULL;
ALTER TABLE clients REPLICA IDENTITY FULL;
ALTER TABLE audit_log REPLICA IDENTITY FULL;
ALTER TABLE gst_recon_runs REPLICA IDENTITY FULL;
ALTER TABLE billing_ledger REPLICA IDENTITY FULL;
ALTER TABLE notice_response_log REPLICA IDENTITY FULL;

-- Add to realtime publication (idempotent)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE compliance_items;
    ALTER PUBLICATION supabase_realtime ADD TABLE documents;
    ALTER PUBLICATION supabase_realtime ADD TABLE notices;
    ALTER PUBLICATION supabase_realtime ADD TABLE invoices;
    ALTER PUBLICATION supabase_realtime ADD TABLE clients;
    ALTER PUBLICATION supabase_realtime ADD TABLE audit_log;
    ALTER PUBLICATION supabase_realtime ADD TABLE gst_recon_runs;
    ALTER PUBLICATION supabase_realtime ADD TABLE billing_ledger;
  END IF;
END;
$$;