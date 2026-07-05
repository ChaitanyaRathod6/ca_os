-- 005_cron.sql
-- Schedule sheet-sync Edge Function to run every 15 minutes
-- Requires: pg_cron and pg_net extensions (enable in Supabase Dashboard → Database → Extensions)

-- Enable extensions (run once)
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule sheet-sync (idempotent — unschedule first if exists)
DO $$
BEGIN
  PERFORM cron.unschedule('sheet-sync-every-15m');
EXCEPTION WHEN OTHERS THEN NULL;
END;
$$;

SELECT cron.schedule(
  'sheet-sync-every-15m',
  '*/15 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://mmmhupmfeanexgseexbe.supabase.co/functions/v1/sheet-sync',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

-- Also schedule pucho-proxy health check every 5 minutes
SELECT cron.schedule(
  'pucho-proxy-healthcheck',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://mmmhupmfeanexgseexbe.supabase.co/functions/v1/pucho-proxy',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{"action":"_health","payload":{}}'::jsonb
  );
  $$
);