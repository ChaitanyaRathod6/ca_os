-- 030_fix_audit_log_rls.sql
-- Add INSERT policy for authenticated users to write to audit_log table, with proper firm/tenant-scoping.

DROP POLICY IF EXISTS "allow authenticated insert on audit_log" ON audit_log;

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
