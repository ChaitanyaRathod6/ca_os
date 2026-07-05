-- 003_storage.sql
-- CA Practice OS v2 — Storage Buckets & Upload Policies

-- ============================================================
-- Storage Buckets
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('documents', 'documents', false, 26214400, ARRAY[
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel', 'text/csv', 'application/json'
  ]),
  ('invoices', 'invoices', false, 26214400, ARRAY[
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp'
  ]),
  ('reports', 'reports', false, 26214400, ARRAY[
    'application/pdf', 'text/csv', 'application/json'
  ]),
  ('firm-assets', 'firm-assets', false, 5242880, ARRAY[
    'image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'
  ])
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- Storage RLS: documents bucket
-- ============================================================
CREATE POLICY "owner_all_documents_bucket" ON storage.objects
  FOR ALL USING (
    bucket_id = 'documents'
    AND auth.uid() = (storage.foldername(name))[1]::uuid
  )
  WITH CHECK (
    bucket_id = 'documents'
    AND auth.uid() = (storage.foldername(name))[1]::uuid
  );

-- ============================================================
-- Storage RLS: invoices bucket
-- ============================================================
CREATE POLICY "owner_all_invoices_bucket" ON storage.objects
  FOR ALL USING (
    bucket_id = 'invoices'
    AND auth.uid() = (storage.foldername(name))[1]::uuid
  )
  WITH CHECK (
    bucket_id = 'invoices'
    AND auth.uid() = (storage.foldername(name))[1]::uuid
  );

-- ============================================================
-- Storage RLS: reports bucket
-- ============================================================
CREATE POLICY "owner_all_reports_bucket" ON storage.objects
  FOR ALL USING (
    bucket_id = 'reports'
    AND auth.uid() = (storage.foldername(name))[1]::uuid
  )
  WITH CHECK (
    bucket_id = 'reports'
    AND auth.uid() = (storage.foldername(name))[1]::uuid
  );

-- ============================================================
-- Storage RLS: firm-assets bucket
-- ============================================================
CREATE POLICY "owner_all_firm_assets_bucket" ON storage.objects
  FOR ALL USING (
    bucket_id = 'firm-assets'
    AND auth.uid() = (storage.foldername(name))[1]::uuid
  )
  WITH CHECK (
    bucket_id = 'firm-assets'
    AND auth.uid() = (storage.foldername(name))[1]::uuid
  );