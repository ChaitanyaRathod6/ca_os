-- 006_add_client_columns.sql
-- Add Google Sheets extra columns to clients table
-- Run via Supabase Dashboard → SQL Editor

ALTER TABLE clients ADD COLUMN IF NOT EXISTS assigned_to TEXT;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS tally_status TEXT DEFAULT 'disconnected';
ALTER TABLE clients ADD COLUMN IF NOT EXISTS next_deadline DATE;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS open_notices INTEGER DEFAULT 0;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS turnover TEXT;