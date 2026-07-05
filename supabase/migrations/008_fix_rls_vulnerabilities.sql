-- 008_fix_rls_vulnerabilities.sql
-- Fix 4 vulnerable staff update/delete policies that lacked firm/tenant scoping.
-- These policies previously only checked "assigned_to = auth.uid()" without
-- verifying that the row belongs to the staff member's firm.
-- A staff member in firm A could update/delete rows belonging to firm B
-- if they knew the ID and were "assigned_to" it.

-- =============================================================================
-- 1. compliance_items: staff_update_compliance + staff_delete_compliance
-- =============================================================================
DROP POLICY IF EXISTS "staff_update_compliance" ON compliance_items;
DROP POLICY IF EXISTS "staff_delete_compliance" ON compliance_items;

CREATE POLICY "staff_update_compliance" ON compliance_items
  FOR UPDATE USING (
    assigned_to = auth.uid()
    AND EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    assigned_to = auth.uid()
    AND EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_delete_compliance" ON compliance_items
  FOR DELETE USING (
    assigned_to = auth.uid()
    AND EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

-- =============================================================================
-- 2. notices: staff_update_notices + staff_delete_notices
-- =============================================================================
DROP POLICY IF EXISTS "staff_update_notices" ON notices;
DROP POLICY IF EXISTS "staff_delete_notices" ON notices;

CREATE POLICY "staff_update_notices" ON notices
  FOR UPDATE USING (
    assigned_to = auth.uid()
    AND EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    assigned_to = auth.uid()
    AND EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_delete_notices" ON notices
  FOR DELETE USING (
    assigned_to = auth.uid()
    AND EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );