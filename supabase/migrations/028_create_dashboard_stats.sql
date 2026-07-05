-- 028_create_dashboard_stats.sql
-- Create dashboard_stats table with snapshot data from Google Sheets export
-- App does NOT consume this table (uses Google Sheets for system_health heartbeat)

DROP TABLE IF EXISTS dashboard_stats CASCADE;

CREATE TABLE dashboard_stats (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ NOT NULL,
  total_clients INTEGER NOT NULL DEFAULT 0,
  active_clients INTEGER NOT NULL DEFAULT 0,
  overdue_compliance INTEGER NOT NULL DEFAULT 0,
  pending_documents INTEGER NOT NULL DEFAULT 0,
  open_notices INTEGER NOT NULL DEFAULT 0,
  last_refreshed TIMESTAMPTZ NOT NULL,
  type TEXT NOT NULL DEFAULT 'dashboard_stats',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE dashboard_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_dashboard_stats" ON dashboard_stats
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_dashboard_stats" ON dashboard_stats
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_dashboard_stats" ON dashboard_stats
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

ALTER TABLE dashboard_stats REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE dashboard_stats;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_dashboard_stats BEFORE UPDATE ON dashboard_stats FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO dashboard_stats
  (id, owner_id, timestamp, total_clients, active_clients, overdue_compliance, pending_documents, open_notices, last_refreshed, type, created_at, updated_at)
VALUES
  ('ds1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-19 00:30:00+00', 20, 18, 1, 15, 9, '2026-06-19 00:30:00+00', 'dashboard_stats', now(), now()),
  ('ds2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-19 03:30:00+00', 20, 18, 1, 15, 9, '2026-06-19 03:30:00+00', 'dashboard_stats', now(), now()),
  ('ds3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-19 06:30:00+00', 20, 18, 1, 15, 9, '2026-06-19 06:30:00+00', 'dashboard_stats', now(), now()),
  ('ds4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-19 09:30:00+00', 20, 19, 1, 14, 9, '2026-06-19 09:30:00+00', 'dashboard_stats', now(), now()),
  ('ds5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-19 12:30:00+00', 20, 19, 2, 14, 9, '2026-06-19 12:30:00+00', 'dashboard_stats', now(), now()),
  ('ds6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-19 15:30:00+00', 20, 19, 2, 14, 8, '2026-06-19 15:30:00+00', 'dashboard_stats', now(), now()),
  ('ds7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-19 18:30:00+00', 20, 19, 2, 13, 8, '2026-06-19 18:30:00+00', 'dashboard_stats', now(), now()),
  ('ds8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-19 21:30:00+00', 20, 19, 2, 13, 8, '2026-06-19 21:30:00+00', 'dashboard_stats', now(), now()),
  ('ds9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-20 00:30:00+00', 20, 19, 2, 13, 8, '2026-06-20 00:30:00+00', 'dashboard_stats', now(), now()),
  ('ds10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-20 03:30:00+00', 20, 19, 2, 13, 8, '2026-06-20 03:30:00+00', 'dashboard_stats', now(), now()),
  ('ds11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-20 06:30:00+00', 20, 20, 2, 12, 8, '2026-06-20 06:30:00+00', 'dashboard_stats', now(), now()),
  ('ds12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-20 09:30:00+00', 20, 20, 1, 12, 8, '2026-06-20 09:30:00+00', 'dashboard_stats', now(), now()),
  ('ds13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-20 12:30:00+00', 20, 20, 1, 12, 7, '2026-06-20 12:30:00+00', 'dashboard_stats', now(), now()),
  ('ds14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-20 15:30:00+00', 20, 20, 1, 12, 7, '2026-06-20 15:30:00+00', 'dashboard_stats', now(), now()),
  ('ds15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-20 18:30:00+00', 20, 20, 0, 12, 7, '2026-06-20 18:30:00+00', 'dashboard_stats', now(), now()),
  ('ds16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-20 21:30:00+00', 20, 20, 0, 12, 7, '2026-06-20 21:30:00+00', 'dashboard_stats', now(), now()),
  ('ds17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-21 00:30:00+00', 20, 20, 0, 11, 7, '2026-06-21 00:30:00+00', 'dashboard_stats', now(), now()),
  ('ds18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-21 03:30:00+00', 20, 20, 0, 11, 7, '2026-06-21 03:30:00+00', 'dashboard_stats', now(), now()),
  ('ds19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-21 06:30:00+00', 20, 19, 0, 11, 7, '2026-06-21 06:30:00+00', 'dashboard_stats', now(), now()),
  ('ds20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-21 09:30:00+00', 20, 19, 1, 14, 10, '2026-06-21 09:30:00+00', 'dashboard_stats', now(), now()),
  ('ds21', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-21 12:30:00+00', 20, 19, 2, 14, 10, '2026-06-21 12:30:00+00', 'dashboard_stats', now(), now()),
  ('ds22', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-21 15:30:00+00', 20, 19, 2, 13, 10, '2026-06-21 15:30:00+00', 'dashboard_stats', now(), now()),
  ('ds23', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-21 18:30:00+00', 20, 19, 2, 13, 9, '2026-06-21 18:30:00+00', 'dashboard_stats', now(), now()),
  ('ds24', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-21 21:30:00+00', 20, 19, 2, 13, 9, '2026-06-21 21:30:00+00', 'dashboard_stats', now(), now()),
  ('ds25', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-22 00:30:00+00', 20, 19, 2, 13, 9, '2026-06-22 00:30:00+00', 'dashboard_stats', now(), now()),
  ('ds26', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-22 03:30:00+00', 20, 20, 2, 12, 9, '2026-06-22 03:30:00+00', 'dashboard_stats', now(), now()),
  ('ds27', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-22 06:30:00+00', 20, 20, 1, 12, 9, '2026-06-22 06:30:00+00', 'dashboard_stats', now(), now()),
  ('ds28', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-22 09:30:00+00', 20, 20, 1, 12, 9, '2026-06-22 09:30:00+00', 'dashboard_stats', now(), now()),
  ('ds29', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-22 12:30:00+00', 20, 20, 1, 11, 9, '2026-06-22 12:30:00+00', 'dashboard_stats', now(), now()),
  ('ds30', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-22 15:30:00+00', 20, 20, 1, 11, 8, '2026-06-22 15:30:00+00', 'dashboard_stats', now(), now()),
  ('ds31', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-22 18:30:00+00', 20, 20, 1, 11, 8, '2026-06-22 18:30:00+00', 'dashboard_stats', now(), now()),
  ('ds32', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-22 21:30:00+00', 20, 20, 1, 11, 8, '2026-06-22 21:30:00+00', 'dashboard_stats', now(), now()),
  ('ds33', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-23 00:30:00+00', 20, 19, 1, 11, 8, '2026-06-23 00:30:00+00', 'dashboard_stats', now(), now()),
  ('ds34', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-23 03:30:00+00', 20, 20, 1, 10, 7, '2026-06-23 03:30:00+00', 'dashboard_stats', now(), now()),
  ('ds35', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-23 06:30:00+00', 20, 20, 0, 10, 7, '2026-06-23 06:30:00+00', 'dashboard_stats', now(), now()),
  ('ds36', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-23 09:30:00+00', 20, 20, 0, 10, 7, '2026-06-23 09:30:00+00', 'dashboard_stats', now(), now()),
  ('ds37', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-23 12:30:00+00', 20, 20, 0, 10, 6, '2026-06-23 12:30:00+00', 'dashboard_stats', now(), now()),
  ('ds38', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-23 15:30:00+00', 20, 20, 0, 10, 6, '2026-06-23 15:30:00+00', 'dashboard_stats', now(), now()),
  ('ds39', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-23 18:30:00+00', 20, 20, 0, 10, 6, '2026-06-23 18:30:00+00', 'dashboard_stats', now(), now()),
  ('ds40', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-23 21:30:00+00', 20, 20, 0, 10, 6, '2026-06-23 21:30:00+00', 'dashboard_stats', now(), now()),
  ('ds41', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-24 00:30:00+00', 21, 21, 0, 10, 6, '2026-06-24 00:30:00+00', 'dashboard_stats', now(), now()),
  ('ds42', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-24 03:30:00+00', 21, 21, 0, 10, 6, '2026-06-24 03:30:00+00', 'dashboard_stats', now(), now()),
  ('ds43', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-24 06:30:00+00', 21, 20, 0, 10, 6, '2026-06-24 06:30:00+00', 'dashboard_stats', now(), now()),
  ('ds44', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-24 09:30:00+00', 21, 20, 1, 15, 12, '2026-06-24 09:30:00+00', 'dashboard_stats', now(), now()),
  ('ds45', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-24 12:30:00+00', 21, 20, 2, 17, 12, '2026-06-24 12:30:00+00', 'dashboard_stats', now(), now()),
  ('ds46', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-24 15:30:00+00', 21, 20, 2, 16, 11, '2026-06-24 15:30:00+00', 'dashboard_stats', now(), now()),
  ('ds47', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-24 18:30:00+00', 21, 20, 2, 15, 11, '2026-06-24 18:30:00+00', 'dashboard_stats', now(), now()),
  ('ds48', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-24 21:30:00+00', 21, 20, 2, 15, 11, '2026-06-24 21:30:00+00', 'dashboard_stats', now(), now()),
  ('ds49', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-25 00:30:00+00', 21, 20, 2, 15, 10, '2026-06-25 00:30:00+00', 'dashboard_stats', now(), now()),
  ('ds50', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2026-06-25 03:30:00+00', 21, 20, 2, 14, 10, '2026-06-25 03:30:00+00', 'dashboard_stats', now(), now());
