-- 009_add_missing_tables.sql
-- Add missing tag column to regulatory_updates, create staff and staff_performance tables
-- with proper RLS policies using auth.jwt() pattern matching existing policies

-- =============================================================================
-- 1. Add tag column to regulatory_updates
-- =============================================================================
ALTER TABLE regulatory_updates ADD COLUMN IF NOT EXISTS tag TEXT;

-- =============================================================================
-- 2. Create staff table
-- =============================================================================
CREATE TABLE IF NOT EXISTS staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'staff',
  permissions TEXT DEFAULT '',
  added_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_staff_owner ON staff(owner_id);

-- =============================================================================
-- 3. Create staff_performance table
-- =============================================================================
CREATE TABLE IF NOT EXISTS staff_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  staff_name TEXT NOT NULL,
  week TEXT NOT NULL,
  filed_count INTEGER DEFAULT 0,
  pending_count INTEGER DEFAULT 0,
  overdue_count INTEGER DEFAULT 0,
  notices_responded INTEGER DEFAULT 0,
  score INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_staff_perf_owner ON staff_performance(owner_id);
CREATE INDEX IF NOT EXISTS idx_staff_perf_staff ON staff_performance(staff_name);
CREATE INDEX IF NOT EXISTS idx_staff_perf_week ON staff_performance(week);

-- =============================================================================
-- 4. Enable RLS on new tables
-- =============================================================================
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_performance ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 5. RLS policies for staff (direct owner_id)
-- =============================================================================
CREATE POLICY "owner_all_staff" ON staff
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_staff" ON staff
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_staff" ON staff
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

-- =============================================================================
-- 6. RLS policies for staff_performance (direct owner_id)
-- =============================================================================
CREATE POLICY "owner_all_staff_perf" ON staff_performance
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_staff_perf" ON staff_performance
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_staff_perf" ON staff_performance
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