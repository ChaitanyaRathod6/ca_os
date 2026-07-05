-- 031_fix_audit_log_and_clients_rls.sql
-- Fix 1: Add INSERT policy for all authenticated users on audit_log
--   The existing "owner_all_audit_log" covers owners (auth.uid() = owner_id).
--   The existing "manager_all_audit_log" covers managers/owners with firm_owner_id metadata.
--   Staff users who are neither the owner nor a manager had NO INSERT path -> caused 403 errors.
--   This blanket policy allows any authenticated user to insert rows they own.

DROP POLICY IF EXISTS "allow authenticated insert on audit_log" ON public.audit_log;
DROP POLICY IF EXISTS "allow_authenticated_insert_audit_log" ON public.audit_log;

CREATE POLICY "allow authenticated insert on audit_log"
ON public.audit_log
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = owner_id
  OR (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  )
);

-- Fix 2: Recreate clients RLS policies explicitly for reliability
DROP POLICY IF EXISTS "owner_all_clients" ON public.clients;
DROP POLICY IF EXISTS "manager_all_clients" ON public.clients;
DROP POLICY IF EXISTS "staff_select_clients" ON public.clients;

-- Owners can do everything on their own clients
CREATE POLICY "owner_all_clients" ON public.clients
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Staff can SELECT clients belonging to their firm
CREATE POLICY "staff_select_clients" ON public.clients
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

-- Managers can do everything on their firm's clients
CREATE POLICY "manager_all_clients" ON public.clients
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
