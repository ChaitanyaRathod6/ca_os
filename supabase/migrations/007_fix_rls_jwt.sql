-- 007_fix_rls_jwt.sql
-- Fix ALL RLS policies: replace SELECT FROM auth.users with auth.jwt()
-- auth.users is not directly queryable by authenticated/anon roles in Supabase.
-- User metadata is available via auth.jwt() -> user_metadata.
-- This fixes the 403 "permission denied for table users" on all 16 tables.

-- =============================================================================
-- 1. DROP ALL EXISTING POLICIES
-- =============================================================================

-- clients
DROP POLICY IF EXISTS "owner_all_clients" ON clients;
DROP POLICY IF EXISTS "staff_read_clients" ON clients;
DROP POLICY IF EXISTS "manager_all_clients" ON clients;

-- compliance_items
DROP POLICY IF EXISTS "owner_all_compliance" ON compliance_items;
DROP POLICY IF EXISTS "staff_select_compliance" ON compliance_items;
DROP POLICY IF EXISTS "staff_update_compliance" ON compliance_items;
DROP POLICY IF EXISTS "staff_insert_compliance" ON compliance_items;
DROP POLICY IF EXISTS "staff_delete_compliance" ON compliance_items;
DROP POLICY IF EXISTS "manager_all_compliance" ON compliance_items;

-- notices
DROP POLICY IF EXISTS "owner_all_notices" ON notices;
DROP POLICY IF EXISTS "staff_select_notices" ON notices;
DROP POLICY IF EXISTS "staff_update_notices" ON notices;
DROP POLICY IF EXISTS "staff_insert_notices" ON notices;
DROP POLICY IF EXISTS "staff_delete_notices" ON notices;
DROP POLICY IF EXISTS "manager_all_notices" ON notices;

-- documents
DROP POLICY IF EXISTS "owner_all_documents" ON documents;
DROP POLICY IF EXISTS "staff_select_documents" ON documents;
DROP POLICY IF EXISTS "staff_insert_documents" ON documents;
DROP POLICY IF EXISTS "staff_delete_documents" ON documents;
DROP POLICY IF EXISTS "manager_all_documents" ON documents;

-- mis_reports
DROP POLICY IF EXISTS "owner_all_mis_reports" ON mis_reports;
DROP POLICY IF EXISTS "staff_select_mis_reports" ON mis_reports;
DROP POLICY IF EXISTS "manager_all_mis_reports" ON mis_reports;

-- invoices
DROP POLICY IF EXISTS "owner_all_invoices" ON invoices;
DROP POLICY IF EXISTS "staff_select_invoices" ON invoices;
DROP POLICY IF EXISTS "staff_insert_invoices" ON invoices;
DROP POLICY IF EXISTS "manager_all_invoices" ON invoices;

-- regulatory_updates
DROP POLICY IF EXISTS "owner_all_regulatory" ON regulatory_updates;
DROP POLICY IF EXISTS "staff_select_regulatory" ON regulatory_updates;
DROP POLICY IF EXISTS "manager_all_regulatory" ON regulatory_updates;

-- firm_settings
DROP POLICY IF EXISTS "owner_all_firm_settings" ON firm_settings;
DROP POLICY IF EXISTS "staff_select_firm_settings" ON firm_settings;
DROP POLICY IF EXISTS "manager_all_firm_settings" ON firm_settings;

-- firm_billing
DROP POLICY IF EXISTS "owner_all_firm_billing" ON firm_billing;
DROP POLICY IF EXISTS "staff_select_firm_billing" ON firm_billing;
DROP POLICY IF EXISTS "manager_all_firm_billing" ON firm_billing;

-- gst_recon_runs
DROP POLICY IF EXISTS "owner_all_gst_recon_runs" ON gst_recon_runs;
DROP POLICY IF EXISTS "staff_select_gst_recon_runs" ON gst_recon_runs;
DROP POLICY IF EXISTS "manager_all_gst_recon_runs" ON gst_recon_runs;

-- service_subscriptions
DROP POLICY IF EXISTS "owner_all_subscriptions" ON service_subscriptions;
DROP POLICY IF EXISTS "staff_select_subscriptions" ON service_subscriptions;
DROP POLICY IF EXISTS "staff_insert_subscriptions" ON service_subscriptions;
DROP POLICY IF EXISTS "manager_all_subscriptions" ON service_subscriptions;

-- audit_log
DROP POLICY IF EXISTS "owner_all_audit_log" ON audit_log;
DROP POLICY IF EXISTS "staff_select_audit_log" ON audit_log;
DROP POLICY IF EXISTS "manager_all_audit_log" ON audit_log;

-- billing_ledger
DROP POLICY IF EXISTS "owner_all_billing_ledger" ON billing_ledger;
DROP POLICY IF EXISTS "staff_select_billing_ledger" ON billing_ledger;
DROP POLICY IF EXISTS "staff_insert_billing_ledger" ON billing_ledger;
DROP POLICY IF EXISTS "manager_all_billing_ledger" ON billing_ledger;

-- document_chase_log
DROP POLICY IF EXISTS "owner_all_chase_log" ON document_chase_log;
DROP POLICY IF EXISTS "staff_select_chase_log" ON document_chase_log;
DROP POLICY IF EXISTS "staff_insert_chase_log" ON document_chase_log;
DROP POLICY IF EXISTS "staff_delete_chase_log" ON document_chase_log;
DROP POLICY IF EXISTS "manager_all_chase_log" ON document_chase_log;

-- gst_recon_details
DROP POLICY IF EXISTS "owner_all_recon_details" ON gst_recon_details;
DROP POLICY IF EXISTS "staff_select_recon_details" ON gst_recon_details;
DROP POLICY IF EXISTS "manager_all_recon_details" ON gst_recon_details;

-- notice_response_log
DROP POLICY IF EXISTS "owner_all_response_log" ON notice_response_log;
DROP POLICY IF EXISTS "staff_select_response_log" ON notice_response_log;
DROP POLICY IF EXISTS "staff_insert_response_log" ON notice_response_log;
DROP POLICY IF EXISTS "staff_delete_response_log" ON notice_response_log;
DROP POLICY IF EXISTS "manager_all_response_log" ON notice_response_log;

-- =============================================================================
-- 2. RECREATE ALL POLICIES USING auth.jwt() INSTEAD OF auth.users
-- =============================================================================
-- Pattern for direct-owner tables:
--   Owner:  auth.uid() = owner_id
--   Staff:  (auth.jwt()->'user_metadata'->>'firm_owner_id')::uuid = owner_id
--   Manager: same as staff + role check
-- Pattern for FK tables:
--   EXISTS via clients FK with firm_owner_id from JWT

-- =============================================================================
-- clients (direct owner_id)
-- =============================================================================
CREATE POLICY "owner_all_clients" ON clients
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_read_clients" ON clients
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_clients" ON clients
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
-- compliance_items (via clients.owner_id)
-- =============================================================================
CREATE POLICY "owner_all_compliance" ON compliance_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_compliance" ON compliance_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_update_compliance" ON compliance_items
  FOR UPDATE USING (assigned_to = auth.uid())
  WITH CHECK (assigned_to = auth.uid());

CREATE POLICY "staff_insert_compliance" ON compliance_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_delete_compliance" ON compliance_items
  FOR DELETE USING (assigned_to = auth.uid());

CREATE POLICY "manager_all_compliance" ON compliance_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

-- =============================================================================
-- notices (via clients.owner_id)
-- =============================================================================
CREATE POLICY "owner_all_notices" ON notices
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_notices" ON notices
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_update_notices" ON notices
  FOR UPDATE USING (assigned_to = auth.uid())
  WITH CHECK (assigned_to = auth.uid());

CREATE POLICY "staff_insert_notices" ON notices
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_delete_notices" ON notices
  FOR DELETE USING (assigned_to = auth.uid());

CREATE POLICY "manager_all_notices" ON notices
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

-- =============================================================================
-- documents (via clients.owner_id)
-- =============================================================================
CREATE POLICY "owner_all_documents" ON documents
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_documents" ON documents
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_insert_documents" ON documents
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_delete_documents" ON documents
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "manager_all_documents" ON documents
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

-- =============================================================================
-- mis_reports (direct owner_id)
-- =============================================================================
CREATE POLICY "owner_all_mis_reports" ON mis_reports
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_mis_reports" ON mis_reports
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_mis_reports" ON mis_reports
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
-- invoices (via clients.owner_id)
-- =============================================================================
CREATE POLICY "owner_all_invoices" ON invoices
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_invoices" ON invoices
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_insert_invoices" ON invoices
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "manager_all_invoices" ON invoices
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

-- =============================================================================
-- regulatory_updates (direct owner_id)
-- =============================================================================
CREATE POLICY "owner_all_regulatory" ON regulatory_updates
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_regulatory" ON regulatory_updates
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_regulatory" ON regulatory_updates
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
-- firm_settings (direct owner_id)
-- =============================================================================
CREATE POLICY "owner_all_firm_settings" ON firm_settings
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_firm_settings" ON firm_settings
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_firm_settings" ON firm_settings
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
-- firm_billing (direct owner_id)
-- =============================================================================
CREATE POLICY "owner_all_firm_billing" ON firm_billing
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_firm_billing" ON firm_billing
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_firm_billing" ON firm_billing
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
-- gst_recon_runs (direct owner_id)
-- =============================================================================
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

-- =============================================================================
-- service_subscriptions (via clients.owner_id)
-- =============================================================================
CREATE POLICY "owner_all_subscriptions" ON service_subscriptions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_subscriptions" ON service_subscriptions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_insert_subscriptions" ON service_subscriptions
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "manager_all_subscriptions" ON service_subscriptions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

-- =============================================================================
-- audit_log (direct owner_id)
-- =============================================================================
CREATE POLICY "owner_all_audit_log" ON audit_log
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_audit_log" ON audit_log
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_audit_log" ON audit_log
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
-- billing_ledger (via clients.owner_id)
-- =============================================================================
CREATE POLICY "owner_all_billing_ledger" ON billing_ledger
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_billing_ledger" ON billing_ledger
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_insert_billing_ledger" ON billing_ledger
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "manager_all_billing_ledger" ON billing_ledger
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id
      AND clients.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid)
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

-- =============================================================================
-- document_chase_log (via documents -> clients.owner_id)
-- =============================================================================
CREATE POLICY "owner_all_chase_log" ON document_chase_log
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM documents d
      JOIN clients c ON c.id = d.client_id
      WHERE d.id = document_id AND c.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM documents d
      JOIN clients c ON c.id = d.client_id
      WHERE d.id = document_id AND c.owner_id = auth.uid()
    )
  );

CREATE POLICY "staff_select_chase_log" ON document_chase_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM documents d
      JOIN clients c ON c.id = d.client_id
      WHERE d.id = document_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_insert_chase_log" ON document_chase_log
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM documents d
      JOIN clients c ON c.id = d.client_id
      WHERE d.id = document_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_delete_chase_log" ON document_chase_log
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM documents d
      JOIN clients c ON c.id = d.client_id
      WHERE d.id = document_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "manager_all_chase_log" ON document_chase_log
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM documents d
      JOIN clients c ON c.id = d.client_id
      WHERE d.id = document_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM documents d
      JOIN clients c ON c.id = d.client_id
      WHERE d.id = document_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

-- =============================================================================
-- gst_recon_details (via gst_recon_runs.owner_id)
-- =============================================================================
CREATE POLICY "owner_all_recon_details" ON gst_recon_details
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM gst_recon_runs
      WHERE gst_recon_runs.id = run_id
      AND gst_recon_runs.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM gst_recon_runs
      WHERE gst_recon_runs.id = run_id
      AND gst_recon_runs.owner_id = auth.uid()
    )
  );

CREATE POLICY "staff_select_recon_details" ON gst_recon_details
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM gst_recon_runs
      WHERE gst_recon_runs.id = run_id
      AND gst_recon_runs.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "manager_all_recon_details" ON gst_recon_details
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM gst_recon_runs
      WHERE gst_recon_runs.id = run_id
      AND gst_recon_runs.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM gst_recon_runs
      WHERE gst_recon_runs.id = run_id
      AND gst_recon_runs.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

-- =============================================================================
-- notice_response_log (via notices -> clients.owner_id)
-- =============================================================================
CREATE POLICY "owner_all_response_log" ON notice_response_log
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM notices n
      JOIN clients c ON c.id = n.client_id
      WHERE n.id = notice_id AND c.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM notices n
      JOIN clients c ON c.id = n.client_id
      WHERE n.id = notice_id AND c.owner_id = auth.uid()
    )
  );

CREATE POLICY "staff_select_response_log" ON notice_response_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM notices n
      JOIN clients c ON c.id = n.client_id
      WHERE n.id = notice_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_insert_response_log" ON notice_response_log
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM notices n
      JOIN clients c ON c.id = n.client_id
      WHERE n.id = notice_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "staff_delete_response_log" ON notice_response_log
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM notices n
      JOIN clients c ON c.id = n.client_id
      WHERE n.id = notice_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );

CREATE POLICY "manager_all_response_log" ON notice_response_log
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM notices n
      JOIN clients c ON c.id = n.client_id
      WHERE n.id = notice_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM notices n
      JOIN clients c ON c.id = n.client_id
      WHERE n.id = notice_id
      AND c.owner_id = (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid
    )
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'staff') IN ('manager', 'owner')
    AND auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
  );