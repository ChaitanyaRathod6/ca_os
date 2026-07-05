-- 020_reset_gst_recon_runs.sql
-- Drop old gst_recon_runs table and recreate with data from Google Sheets export
-- App uses gstReconRuns store, FK_NAME_RESOLVE on client_id -> client
-- Client names resolved to client_id using clients table mapping
-- Added missing_in_portal column (app writes it)

DROP TABLE IF EXISTS gst_recon_runs CASCADE;

CREATE TABLE gst_recon_runs (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  period TEXT,
  run_date TIMESTAMPTZ DEFAULT now(),
  status TEXT DEFAULT 'pending',
  matched_count INTEGER DEFAULT 0,
  mismatched_count INTEGER DEFAULT 0,
  gstr2b_count INTEGER DEFAULT 0,
  books_count INTEGER DEFAULT 0,
  itc_at_risk INTEGER DEFAULT 0,
  duration_sec INTEGER DEFAULT 0,
  missing_in_portal INTEGER DEFAULT 0,
  triggered_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_gst_recon_owner ON gst_recon_runs(owner_id);
CREATE INDEX idx_gst_recon_client ON gst_recon_runs(client_id);

ALTER TABLE gst_recon_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_gst_recon_runs" ON gst_recon_runs
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_gst_recon_runs" ON gst_recon_runs
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_gst_recon_runs" ON gst_recon_runs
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

ALTER TABLE gst_recon_runs REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE gst_recon_runs;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_gst_recon_runs BEFORE UPDATE ON gst_recon_runs FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO gst_recon_runs
  (id, owner_id, client_id, period, run_date, status, matched_count, mismatched_count, gstr2b_count, books_count, itc_at_risk, duration_sec, missing_in_portal, triggered_by, created_at)
VALUES
  ('r1', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'January 2026', '2026-03-23', 'completed', 497, 34, 550, 500, 16245, 108, 0, 'Neha', now()),
  ('r2', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'Mar 2026', '2026-04-05', 'in_progress', 494, 78, 585, 503, 88573, 54, 0, 'Rahul', now()),
  ('r3', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '26', 'Q1 FY27', '2026-03-14', 'completed', 326, 37, 371, 329, 124004, 101, 0, 'Vikram', now()),
  ('r4', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'Jun 2026', '2026-04-03', 'failed', 248, 62, 319, 256, 80778, 54, 0, 'Neha', now()),
  ('r5', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Jun 2026', '2026-05-20', 'failed', 381, 5, 404, 384, 27468, 69, 0, 'Anjali', now()),
  ('r6', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'Q1 FY27', '2026-04-30', 'in_progress', 350, 56, 414, 352, 84802, 37, 0, 'Vikram', now()),
  ('r7', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'Q1 FY27', '2026-04-19', 'failed', 232, 69, 309, 239, 131442, 44, 0, 'Anjali', now()),
  ('r8', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '26', 'Apr 2026', '2026-06-03', 'failed', 55, 50, 113, 59, 34738, 54, 0, 'Neha', now()),
  ('r9', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'Jun 2026', '2026-02-10', 'completed', 158, 30, 190, 160, 73524, 70, 0, 'Priya', now()),
  ('r10', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Q1 FY27', '2026-03-15', 'completed', 98, 63, 178, 105, 4755, 77, 0, 'Priya', now()),
  ('r11', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '6', 'Jun 2026', '2026-03-20', 'completed', 181, 72, 258, 182, 146969, 20, 0, 'Amit', now()),
  ('r12', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'Jun 2026', '2026-03-09', 'completed', 355, 9, 376, 361, 69610, 92, 0, 'Neha', now()),
  ('r13', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '25', 'Q1 FY27', '2026-05-02', 'completed', 198, 80, 284, 205, 100329, 26, 0, 'Vikram', now()),
  ('r14', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'Q1 FY27', '2026-03-11', 'in_progress', 376, 27, 405, 382, 16728, 77, 0, 'Vikram', now()),
  ('r15', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '11', 'Apr 2026', '2026-04-02', 'completed', 436, 50, 495, 438, 41177, 95, 0, 'Neha', now()),
  ('r16', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Mar 2026', '2026-02-27', 'completed', 415, 42, 471, 421, 39629, 109, 0, 'Neha', now()),
  ('r17', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '9', 'Mar 2026', '2026-04-17', 'completed', 341, 30, 386, 349, 129384, 69, 0, 'Anjali', now()),
  ('r18', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'Jun 2026', '2026-03-14', 'completed', 50, 21, 75, 51, 118277, 9, 0, 'Neha', now()),
  ('r19', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '49', 'May 2026', '2026-05-09', 'completed', 59, 79, 149, 59, 149100, 81, 0, 'Amit', now()),
  ('r20', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '6', 'Mar 2026', '2026-03-07', 'completed', 489, 11, 517, 490, 98598, 27, 0, 'Neha', now()),
  ('r21', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '10', 'Q1 FY27', '2026-01-08', 'completed', 216, 20, 254, 219, 147831, 80, 0, 'Priya', now()),
  ('r22', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'Jun 2026', '2026-06-08', 'failed', 200, 9, 222, 209, 107234, 27, 0, 'Anjali', now()),
  ('r23', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '26', 'Jun 2026', '2026-03-30', 'completed', 273, 70, 361, 274, 129330, 78, 0, 'Rahul', now()),
  ('r24', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'Mar 2026', '2026-05-28', 'completed', 208, 51, 275, 208, 149175, 57, 0, 'Anjali', now()),
  ('r25', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'Apr 2026', '2026-04-02', 'completed', 228, 48, 293, 235, 125444, 28, 0, 'Rahul', now()),
  ('r26', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '26', 'Mar 2026', '2026-04-11', 'failed', 93, 64, 171, 94, 30134, 35, 0, 'Vikram', now()),
  ('r27', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'Mar 2026', '2026-05-25', 'completed', 452, 42, 513, 462, 74232, 50, 0, 'Rahul', now()),
  ('r28', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '27', 'Jun 2026', '2026-05-05', 'in_progress', 240, 53, 301, 246, 27481, 46, 0, 'Neha', now()),
  ('r29', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'Jun 2026', '2026-05-25', 'completed', 324, 76, 411, 329, 49988, 58, 0, 'Amit', now()),
  ('r30', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Apr 2026', '2026-01-15', 'completed', 106, 5, 117, 114, 9513, 46, 0, 'Amit', now()),
  ('r31', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '27', 'Jun 2026', '2026-01-01', 'completed', 189, 65, 259, 193, 88507, 117, 0, 'Rahul', now()),
  ('r32', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'Jun 2026', '2026-02-27', 'completed', 152, 75, 237, 154, 94143, 43, 0, 'Anjali', now()),
  ('r33', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '49', 'Mar 2026', '2026-05-27', 'failed', 408, 24, 448, 415, 2839, 37, 0, 'Vikram', now()),
  ('r34', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '2', 'May 2026', '2026-06-16', 'completed', 166, 65, 239, 170, 48418, 68, 0, 'Anjali', now()),
  ('r35', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '27', 'Q1 FY27', '2026-04-07', 'failed', 468, 26, 513, 469, 64790, 80, 0, 'Priya', now()),
  ('r36', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '27', 'Q1 FY27', '2026-03-11', 'completed', 459, 42, 516, 464, 66432, 32, 0, 'Neha', now()),
  ('r37', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'Q1 FY27', '2026-02-03', 'completed', 330, 11, 350, 340, 95822, 13, 0, 'Amit', now()),
  ('r38', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'Apr 2026', '2026-01-27', 'in_progress', 435, 77, 526, 440, 21058, 18, 0, 'Amit', now()),
  ('r39', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'Mar 2026', '2026-06-18', 'completed', 380, 41, 437, 381, 9799, 103, 0, 'Rahul', now()),
  ('r40', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '16', 'Mar 2026', '2026-04-18', 'in_progress', 179, 23, 221, 185, 113438, 86, 0, 'Vikram', now()),
  ('r41', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '26', 'Q1 FY27', '2026-05-22', 'failed', 60, 38, 102, 63, 74997, 49, 0, 'Amit', now()),
  ('r42', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '31', 'May 2026', '2026-03-18', 'completed', 240, 75, 334, 249, 131406, 36, 0, 'Anjali', now()),
  ('r43', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '10', 'Q1 FY27', '2026-05-30', 'failed', 84, 51, 151, 92, 67795, 23, 0, 'Vikram', now()),
  ('r44', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '24', 'Jun 2026', '2026-03-28', 'completed', 420, 24, 458, 426, 31819, 113, 0, 'Priya', now()),
  ('r45', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '3', 'Q1 FY27', '2026-06-08', 'in_progress', 245, 17, 273, 246, 70071, 69, 0, 'Rahul', now()),
  ('r46', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'Q1 FY27', '2026-05-06', 'failed', 374, 39, 432, 375, 61398, 63, 0, 'Vikram', now()),
  ('r47', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '27', 'Mar 2026', '2026-01-07', 'failed', 268, 71, 345, 274, 112695, 36, 0, 'Neha', now()),
  ('r48', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '34', 'May 2026', '2026-03-08', 'completed', 375, 71, 446, 380, 77568, 115, 0, 'Anjali', now()),
  ('r49', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '26', 'Mar 2026', '2026-02-22', 'completed', 310, 64, 380, 314, 112062, 115, 0, 'Vikram', now()),
  ('r50', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '4', 'Apr 2026', '2026-03-11', 'failed', 448, 5, 453, 448, 17851, 31, 0, 'Amit', now()),
  ('dc95a7fd-afeb-40a1-90b8-488ea0cb672e', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'May 2026', '2026-06-25T07:02:12.341Z', 'pending', 0, 0, 0, 0, 0, 0, 0, '9569403918', now()),
  ('d720170a-ef9f-4a61-a636-058e4684f938', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'May 2026', '2026-06-25T07:05:28.721Z', 'pending', 0, 0, 0, 0, 0, 0, 0, '9569403918', now()),
  ('2a1d7cbc-d4bf-4954-abf1-67a1179f8486', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'May 2026', '2026-06-25T08:59:33.860Z', 'pending', 0, 0, 0, 0, 0, 0, 0, '9569403918', now()),
  ('RECON-1782891857076', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, '1', 'May 2026', '2026-07-01T07:44:17.076Z', 'pending', 0, 0, 0, 0, 0, 0, 0, '9569403918', now());
