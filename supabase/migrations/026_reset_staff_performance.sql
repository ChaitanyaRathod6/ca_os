-- 026_reset_staff_performance.sql
-- Drop old staff_performance table and recreate with data from Google Sheets export
-- App maps: filed_count->filedCount, pending_count->pendingCount, overdue_count->overdueCount, notices_responded->noticesResponded

DROP TABLE IF EXISTS staff_performance CASCADE;

CREATE TABLE staff_performance (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  staff_name TEXT NOT NULL,
  week TEXT NOT NULL,
  filed_count INTEGER NOT NULL DEFAULT 0,
  pending_count INTEGER NOT NULL DEFAULT 0,
  overdue_count INTEGER NOT NULL DEFAULT 0,
  notices_responded INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE staff_performance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_staff_performance" ON staff_performance
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_staff_performance" ON staff_performance
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_staff_performance" ON staff_performance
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

ALTER TABLE staff_performance REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE staff_performance;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_staff_performance BEFORE UPDATE ON staff_performance FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO staff_performance
  (id, owner_id, staff_name, week, filed_count, pending_count, overdue_count, notices_responded, score, created_at, updated_at)
VALUES
  ('sp1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W23', 10, 2, 4, 6, 74, now(), now()),
  ('sp2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W22', 5, 5, 2, 1, 48, now(), now()),
  ('sp3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W23', 9, 3, 1, 6, 97, now(), now()),
  ('sp4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W26', 15, 3, 2, 5, 100, now(), now()),
  ('sp5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W24', 15, 3, 3, 6, 100, now(), now()),
  ('sp6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W20', 12, 6, 3, 6, 86, now(), now()),
  ('sp7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W20', 15, 7, 2, 5, 100, now(), now()),
  ('sp8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W24', 14, 4, 3, 3, 91, now(), now()),
  ('sp9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W22', 12, 5, 0, 5, 100, now(), now()),
  ('sp10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W20', 11, 6, 3, 4, 75, now(), now()),
  ('sp11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W22', 11, 8, 1, 4, 91, now(), now()),
  ('sp12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W20', 3, 8, 3, 5, 34, now(), now()),
  ('sp13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W23', 5, 6, 1, 3, 62, now(), now()),
  ('sp14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W20', 9, 4, 2, 4, 79, now(), now()),
  ('sp15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W25', 6, 2, 2, 1, 59, now(), now()),
  ('sp16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W20', 15, 8, 3, 1, 82, now(), now()),
  ('sp17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W20', 9, 4, 4, 1, 50, now(), now()),
  ('sp18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W26', 15, 7, 1, 3, 100, now(), now()),
  ('sp19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W20', 4, 5, 1, 3, 59, now(), now()),
  ('sp20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W26', 14, 2, 2, 2, 100, now(), now()),
  ('sp21', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W26', 13, 4, 1, 5, 100, now(), now()),
  ('sp22', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W22', 9, 7, 1, 4, 83, now(), now()),
  ('sp23', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W22', 10, 2, 1, 2, 92, now(), now()),
  ('sp24', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W25', 14, 3, 4, 5, 89, now(), now()),
  ('sp25', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W22', 6, 6, 4, 1, 31, now(), now()),
  ('sp26', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W26', 7, 5, 2, 5, 70, now(), now()),
  ('sp27', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W22', 7, 5, 1, 6, 83, now(), now()),
  ('sp28', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W24', 12, 4, 3, 4, 84, now(), now()),
  ('sp29', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W25', 15, 3, 1, 1, 100, now(), now()),
  ('sp30', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W25', 10, 7, 3, 5, 71, now(), now()),
  ('sp31', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W26', 12, 4, 1, 4, 100, now(), now()),
  ('sp32', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W22', 3, 3, 0, 6, 77, now(), now()),
  ('sp33', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W26', 13, 4, 4, 6, 85, now(), now()),
  ('sp34', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W26', 15, 3, 3, 4, 100, now(), now()),
  ('sp35', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W20', 9, 6, 2, 6, 81, now(), now()),
  ('sp36', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W21', 15, 5, 0, 5, 100, now(), now()),
  ('sp37', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W20', 8, 6, 3, 3, 57, now(), now()),
  ('sp38', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W20', 13, 8, 1, 6, 100, now(), now()),
  ('sp39', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W21', 7, 3, 1, 5, 84, now(), now()),
  ('sp40', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W21', 9, 3, 3, 1, 62, now(), now()),
  ('sp41', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W22', 10, 6, 1, 3, 87, now(), now()),
  ('sp42', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W20', 12, 6, 3, 4, 80, now(), now()),
  ('sp43', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W22', 12, 8, 0, 4, 100, now(), now()),
  ('sp44', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W25', 8, 8, 1, 2, 70, now(), now()),
  ('sp45', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W21', 10, 6, 1, 5, 93, now(), now()),
  ('sp46', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W25', 13, 6, 0, 5, 100, now(), now()),
  ('sp47', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Amit', '2026-W24', 11, 6, 3, 4, 75, now(), now()),
  ('sp48', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Priya', '2026-W24', 4, 6, 0, 2, 64, now(), now()),
  ('sp49', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Neha', '2026-W23', 5, 2, 1, 6, 79, now(), now()),
  ('sp50', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Rahul', '2026-W24', 3, 7, 3, 2, 27, now(), now());
