const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 025_reset_gst_recon_details.sql
-- Drop old gst_recon_details table and recreate with data from Google Sheets export
-- App writes via addGstReconDetails(): id, run_id, vendor_name, vendor_gstin, invoice_no, invoice_date, taxable_value, tax_amount, books_amount, books_tax, match_status, difference, action_taken

DROP TABLE IF EXISTS gst_recon_details CASCADE;

CREATE TABLE gst_recon_details (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_id TEXT NOT NULL,
  vendor_name TEXT NOT NULL,
  vendor_gstin TEXT NOT NULL,
  invoice_no TEXT NOT NULL,
  invoice_date DATE NOT NULL,
  taxable_value INTEGER NOT NULL,
  tax_amount INTEGER NOT NULL,
  books_amount INTEGER NOT NULL,
  books_tax INTEGER NOT NULL,
  match_status TEXT NOT NULL,
  difference INTEGER DEFAULT 0,
  action_taken TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_gst_recon_details_run ON gst_recon_details(run_id);

ALTER TABLE gst_recon_details ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_gst_recon_details" ON gst_recon_details
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_gst_recon_details" ON gst_recon_details
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_gst_recon_details" ON gst_recon_details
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

ALTER TABLE gst_recon_details REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE gst_recon_details;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_gst_recon_details BEFORE UPDATE ON gst_recon_details FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

`;

const INSERT_COLS =
`INSERT INTO gst_recon_details
  (id, owner_id, run_id, vendor_name, vendor_gstin, invoice_no, invoice_date, taxable_value, tax_amount, books_amount, books_tax, match_status, difference, action_taken, created_at, updated_at)
VALUES`;

const OWNER_ID = "'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid";

function escapeSql(str) {
  if (str === null || str === undefined) return 'NULL';
  return str;
}

function splitTopLevelValues(text) {
  const vals = [];
  let buf = '';
  let depth = 0;
  let inStr = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\'' && (i === 0 || text[i - 1] !== '\\')) { inStr = !inStr; buf += ch; continue; }
    if (inStr) { buf += ch; continue; }
    if (ch === '(') depth++; else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { vals.push(buf.trim()); buf = ''; }
    else buf += ch;
  }
  if (buf.trim()) vals.push(buf.trim());
  return vals;
}

// Find "FROM (" then parse everything between the outermost parens
const fromIdx = raw.indexOf('FROM');
const fromBlock = raw.substring(fromIdx);

// Find opening paren after FROM
const openParen = fromBlock.indexOf('(');
let depth = 0, inStr = false;
let endIdx = -1;
for (let i = openParen; i < fromBlock.length; i++) {
  const ch = fromBlock[i];
  if (ch === '\'' && (i === 0 || fromBlock[i - 1] !== '\\')) { inStr = !inStr; continue; }
  if (inStr) continue;
  if (ch === '(') depth++;
  else if (ch === ')') { depth--; if (depth === 0) { endIdx = i; break; } }
}

// Get the inner content between outermost parens
const innerBlock = fromBlock.substring(openParen + 1, endIdx);

// Find VALUES inside
const valuesStart = innerBlock.indexOf('VALUES');
const afterValues = innerBlock.substring(valuesStart + 6);

// Parse tuples from after VALUES
const rowStrs = [];
depth = 0; inStr = false;
let current = '';
for (let i = 0; i < afterValues.length; i++) {
  const ch = afterValues[i];
  if (ch === '\'' && (i === 0 || afterValues[i - 1] !== '\\')) {
    inStr = !inStr;
    if (depth > 0) current += ch;
    continue;
  }
  if (inStr) { if (depth > 0) current += ch; continue; }
  if (ch === '(') {
    if (depth === 0) current = '';
    depth++; current += ch;
  } else if (ch === ')') {
    depth--;
    if (depth === 0) { current += ch; rowStrs.push(current); current = ''; }
    else current += ch;
  } else if (depth > 0) current += ch;
}

const filtered = rowStrs.filter(s => /^\s*\(/.test(s));
console.log('Parsed:', filtered.length, 'tuples');

const transformed = filtered.map((row, idx) => {
  const inner = row.substring(1, row.length - 1);
  const vals = splitTopLevelValues(inner);

  if (vals.length < 12) {
    console.error('Row ' + (idx + 1) + ': expected 12 values, got ' + vals.length);
    return '  -- ERROR row ' + (idx + 1) + ': ' + vals.length + ' values';
  }

  // Input: run_id, vendor_name, vendor_gstin, invoice_no, invoice_date, taxable_value, tax_amount, books_amount, books_tax, match_status, difference, action_taken
  const run_id          = vals[0];
  const vendor_name     = vals[1];
  const vendor_gstin    = vals[2];
  const invoice_no      = vals[3];
  const invoice_date    = escapeSql(vals[4]);
  const taxable_value   = Math.round(parseFloat(vals[5]) || 0);
  const tax_amount      = Math.round(parseFloat(vals[6]) || 0);
  const books_amount    = Math.round(parseFloat(vals[7]) || 0);
  const books_tax       = Math.round(parseFloat(vals[8]) || 0);
  const match_status    = vals[9];
  const difference      = Math.round(parseFloat(vals[10]) || 0);

  let action_taken = 'NULL';
  if (vals[11] && vals[11].toLowerCase() !== 'null') {
    action_taken = vals[11];
  }

  const newId = 'grd' + (idx + 1);
  const quotedId = '\'' + newId + '\'';

  const newVals = [
    quotedId,            // id
    OWNER_ID,            // owner_id
    run_id,              // run_id
    vendor_name,         // vendor_name
    vendor_gstin,        // vendor_gstin
    invoice_no,          // invoice_no
    invoice_date,        // invoice_date
    taxable_value,       // taxable_value (INTEGER)
    tax_amount,          // tax_amount (INTEGER)
    books_amount,        // books_amount (INTEGER)
    books_tax,           // books_tax (INTEGER)
    match_status,        // match_status
    difference,          // difference (INTEGER)
    action_taken,        // action_taken
    'now()',             // created_at
    'now()',             // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
const outCount = transformed.filter(r => !r.startsWith('  --')).length;
console.log('Input rows:', filtered.length, 'Output rows:', outCount);
if (outCount === 0) process.exit(1);