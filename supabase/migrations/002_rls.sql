-- 002_rls.sql
-- CA Practice OS v2 — Row-Level Security Policies
-- 3 role tiers: owner, manager, staff
-- All policies scoped by owner_id (direct) or client_id → owner_id (indirect)

-- ============================================================
-- Helper: Get user's firm (owner_id) from auth.users raw_user_meta_data
-- ============================================================

-- The firm_owner_id is stored in user metadata during registration.
-- For staff/manager users, their metadata includes 'firm_owner_id' pointing to the CA firm owner.

-- ============================================================
-- 1. clients (direct owner scoping)
-- ============================================================
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_clients" ON clients
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_read_clients" ON clients
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
    )
  );

-- ============================================================
-- 2. compliance_items (via clients.owner_id)
-- ============================================================
ALTER TABLE compliance_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_compliance" ON compliance_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_compliance" ON compliance_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()
    ))
  );

CREATE POLICY "staff_update_compliance" ON compliance_items
  FOR UPDATE USING (assigned_to = auth.uid())
  WITH CHECK (assigned_to = auth.uid());

-- ============================================================
-- 3. notices (via clients.owner_id)
-- ============================================================
ALTER TABLE notices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_notices" ON notices
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_notices" ON notices
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()
    ))
  );

CREATE POLICY "staff_update_notices" ON notices
  FOR UPDATE USING (assigned_to = auth.uid())
  WITH CHECK (assigned_to = auth.uid());

-- ============================================================
-- 4. documents (via clients.owner_id)
-- ============================================================
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_documents" ON documents
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_documents" ON documents
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()
    ))
  );

-- ============================================================
-- 5. mis_reports (direct owner scoping)
-- ============================================================
ALTER TABLE mis_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_mis_reports" ON mis_reports
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_mis_reports" ON mis_reports
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
    )
  );

-- ============================================================
-- 6. invoices (via clients.owner_id)
-- ============================================================
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_invoices" ON invoices
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_invoices" ON invoices
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()
    ))
  );

-- ============================================================
-- 7. regulatory_updates (direct owner scoping)
-- ============================================================
ALTER TABLE regulatory_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_regulatory" ON regulatory_updates
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_regulatory" ON regulatory_updates
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
    )
  );

-- ============================================================
-- 8. firm_settings (direct owner scoping)
-- ============================================================
ALTER TABLE firm_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_firm_settings" ON firm_settings
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_firm_settings" ON firm_settings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
    )
  );

-- ============================================================
-- 9. firm_billing (direct owner scoping)
-- ============================================================
ALTER TABLE firm_billing ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_firm_billing" ON firm_billing
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_firm_billing" ON firm_billing
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
    )
  );

-- ============================================================
-- 10. gst_recon_runs (direct owner scoping + client FK)
-- ============================================================
ALTER TABLE gst_recon_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_gst_recon_runs" ON gst_recon_runs
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_gst_recon_runs" ON gst_recon_runs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
    )
  );

-- ============================================================
-- 11. service_subscriptions (via clients.owner_id)
-- ============================================================
ALTER TABLE service_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_subscriptions" ON service_subscriptions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_subscriptions" ON service_subscriptions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()
    ))
  );

-- ============================================================
-- 12. audit_log (direct owner scoping)
-- ============================================================
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_audit_log" ON audit_log
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_audit_log" ON audit_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
    )
  );

-- ============================================================
-- 13. billing_ledger (via clients.owner_id)
-- ============================================================
ALTER TABLE billing_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_billing_ledger" ON billing_ledger
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = auth.uid())
  );

CREATE POLICY "staff_select_billing_ledger" ON billing_ledger
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()
    ))
  );

-- ============================================================
-- 14. document_chase_log (via documents → clients.owner_id)
-- ============================================================
ALTER TABLE document_chase_log ENABLE ROW LEVEL SECURITY;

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
      AND c.owner_id = (SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid())
    )
  );

-- ============================================================
-- 15. gst_recon_details (via gst_recon_runs.owner_id)
-- ============================================================
ALTER TABLE gst_recon_details ENABLE ROW LEVEL SECURITY;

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
      AND gst_recon_runs.owner_id = (
        SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()
      )
    )
  );

-- ============================================================
-- 16. notice_response_log (via notices → clients.owner_id)
-- ============================================================
ALTER TABLE notice_response_log ENABLE ROW LEVEL SECURITY;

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
      AND c.owner_id = (SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid())
    )
  );

-- ============================================================
-- MANAGER POLICIES (full CRUD firm-wide, identified by firm_owner_id metadata)
-- ============================================================

-- 1. clients
CREATE POLICY "manager_all_clients" ON clients
  FOR ALL USING (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 2. compliance_items
CREATE POLICY "manager_all_compliance" ON compliance_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 3. notices
CREATE POLICY "manager_all_notices" ON notices
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 4. documents
CREATE POLICY "manager_all_documents" ON documents
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 5. mis_reports
CREATE POLICY "manager_all_mis_reports" ON mis_reports
  FOR ALL USING (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 6. invoices
CREATE POLICY "manager_all_invoices" ON invoices
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 7. regulatory_updates
CREATE POLICY "manager_all_regulatory" ON regulatory_updates
  FOR ALL USING (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 8. firm_settings
CREATE POLICY "manager_all_firm_settings" ON firm_settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 9. firm_billing
CREATE POLICY "manager_all_firm_billing" ON firm_billing
  FOR ALL USING (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 10. gst_recon_runs
CREATE POLICY "manager_all_gst_recon_runs" ON gst_recon_runs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 11. service_subscriptions
CREATE POLICY "manager_all_subscriptions" ON service_subscriptions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 12. audit_log
CREATE POLICY "manager_all_audit_log" ON audit_log
  FOR ALL USING (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'firm_owner_id' = owner_id::text
      AND u.raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 13. billing_ledger
CREATE POLICY "manager_all_billing_ledger" ON billing_ledger
  FOR ALL USING (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM clients WHERE clients.id = client_id AND clients.owner_id = (
      SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid()))
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 14. document_chase_log
CREATE POLICY "manager_all_chase_log" ON document_chase_log
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM documents d JOIN clients c ON c.id = d.client_id
      WHERE d.id = document_id AND c.owner_id = (
        SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid())
    )
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM documents d JOIN clients c ON c.id = d.client_id
      WHERE d.id = document_id AND c.owner_id = (
        SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid())
    )
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 15. gst_recon_details
CREATE POLICY "manager_all_recon_details" ON gst_recon_details
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM gst_recon_runs
      WHERE gst_recon_runs.id = run_id AND gst_recon_runs.owner_id = (
        SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid())
    )
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM gst_recon_runs
      WHERE gst_recon_runs.id = run_id AND gst_recon_runs.owner_id = (
        SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid())
    )
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- 16. notice_response_log
CREATE POLICY "manager_all_response_log" ON notice_response_log
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM notices n JOIN clients c ON c.id = n.client_id
      WHERE n.id = notice_id AND c.owner_id = (
        SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid())
    )
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM notices n JOIN clients c ON c.id = n.client_id
      WHERE n.id = notice_id AND c.owner_id = (
        SELECT (raw_user_meta_data->>'firm_owner_id')::uuid FROM auth.users WHERE id = auth.uid())
    )
    AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' IN ('manager', 'owner'))
  );

-- ============================================================
-- STAFF INSERT POLICIES (firm-scoped data entry for operational tables)
-- ============================================================

CREATE POLICY "staff_insert_compliance" ON compliance_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c JOIN auth.users u ON u.id = auth.uid()
      WHERE c.id = client_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

CREATE POLICY "staff_insert_notices" ON notices
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c JOIN auth.users u ON u.id = auth.uid()
      WHERE c.id = client_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

CREATE POLICY "staff_insert_documents" ON documents
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c JOIN auth.users u ON u.id = auth.uid()
      WHERE c.id = client_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

CREATE POLICY "staff_insert_invoices" ON invoices
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c JOIN auth.users u ON u.id = auth.uid()
      WHERE c.id = client_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

CREATE POLICY "staff_insert_chase_log" ON document_chase_log
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM documents d JOIN clients c ON c.id = d.client_id
      JOIN auth.users u ON u.id = auth.uid()
      WHERE d.id = document_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

CREATE POLICY "staff_insert_response_log" ON notice_response_log
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM notices n JOIN clients c ON c.id = n.client_id
      JOIN auth.users u ON u.id = auth.uid()
      WHERE n.id = notice_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

CREATE POLICY "staff_insert_subscriptions" ON service_subscriptions
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c JOIN auth.users u ON u.id = auth.uid()
      WHERE c.id = client_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

CREATE POLICY "staff_insert_billing_ledger" ON billing_ledger
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c JOIN auth.users u ON u.id = auth.uid()
      WHERE c.id = client_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

-- ============================================================
-- STAFF DELETE POLICIES (own task assignments only)
-- ============================================================

CREATE POLICY "staff_delete_compliance" ON compliance_items
  FOR DELETE USING (assigned_to = auth.uid());

CREATE POLICY "staff_delete_notices" ON notices
  FOR DELETE USING (assigned_to = auth.uid());

CREATE POLICY "staff_delete_documents" ON documents
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM clients c JOIN auth.users u ON u.id = auth.uid()
      WHERE c.id = client_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

CREATE POLICY "staff_delete_chase_log" ON document_chase_log
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM documents d JOIN clients c ON c.id = d.client_id
      JOIN auth.users u ON u.id = auth.uid()
      WHERE d.id = document_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );

CREATE POLICY "staff_delete_response_log" ON notice_response_log
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM notices n JOIN clients c ON c.id = n.client_id
      JOIN auth.users u ON u.id = auth.uid()
      WHERE n.id = notice_id AND c.owner_id = (u.raw_user_meta_data->>'firm_owner_id')::uuid)
  );