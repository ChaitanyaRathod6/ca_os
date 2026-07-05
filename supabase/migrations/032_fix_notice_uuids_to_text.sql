-- 032_fix_notice_uuids_to_text.sql
-- Fix UUID→TEXT mismatch for notices and notice_response_log
-- (same pattern as migration 010 which fixed clients.id to TEXT)

-- 1. Drop FK constraints that reference UUID columns
ALTER TABLE notice_response_log DROP CONSTRAINT IF EXISTS notice_response_log_notice_id_fkey;
ALTER TABLE notice_response_log DROP CONSTRAINT IF EXISTS notice_response_log_approved_by_fkey;
ALTER TABLE notices DROP CONSTRAINT IF EXISTS notices_client_id_fkey;

-- 2. Alter notices columns from UUID to TEXT
ALTER TABLE notices ALTER COLUMN id TYPE TEXT;
ALTER TABLE notices ALTER COLUMN client_id TYPE TEXT;
ALTER TABLE notices ALTER COLUMN id SET DEFAULT NULL;

-- 3. Alter notice_response_log columns
ALTER TABLE notice_response_log ALTER COLUMN id TYPE TEXT;
ALTER TABLE notice_response_log ALTER COLUMN notice_id TYPE TEXT;
ALTER TABLE notice_response_log ALTER COLUMN approved_by TYPE TEXT;

-- 4. Use text-based default for notice_response_log PK
ALTER TABLE notice_response_log ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;

-- 5. Recreate indexes (old ones may be invalid after type change)
DROP INDEX IF EXISTS idx_response_notice;
CREATE INDEX IF NOT EXISTS idx_response_notice ON notice_response_log(notice_id);