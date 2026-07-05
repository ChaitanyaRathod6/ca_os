const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 016_reset_invoices.sql
-- Drop old invoices table and recreate with data from Google Sheets export
-- C001-C010 placeholder clients inserted by 015_reset_mis_reports.sql (ON CONFLICT DO NOTHING)
-- FK is nullable for rows with NULL client_ref_id (stub/bulk rows)

DROP TABLE IF EXISTS invoices CASCADE;

CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  invoice_no TEXT,
  date DATE,
  amount INTEGER DEFAULT 0,
  tax_amount INTEGER DEFAULT 0,
  total INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',
  vendor TEXT,
  vendor_gstin TEXT,
  category TEXT,
  ocr_data JSONB,
  tally_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_invoices_client ON invoices(client_id);
CREATE INDEX idx_invoices_status ON invoices(status);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_invoices" ON invoices
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_invoices" ON invoices
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_invoices" ON invoices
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

ALTER TABLE invoices REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE invoices;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_invoices BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

INSERT INTO clients (id, owner_id, firm_name, gstin, pan, contact_name, phone, email, address, services, status, next_deadline, open_notices, tally_status, assigned_to, turnover_display, turnover_cr)
VALUES
  ('C001', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Global Tech Solutions', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C002', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Ramesh Trading Co', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C003', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'BlueSky Logistics', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C004', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Reddy Builders', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C005', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Venkatesh & Sons', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C006', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Mehta Jewelers', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C007', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Pune IT Services', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C008', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Kerala Spices Export', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C009', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Delhi Automotives', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL),
  ('C010', 'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid, 'Sharma Enterprises', NULL, NULL, '', NULL, NULL, NULL, '{}', 'active', NULL, 0, 'disconnected', NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

`;

const INSERT_COLS =
`INSERT INTO invoices
  (id, owner_id, client_id, invoice_no, date, amount, tax_amount, total, status, vendor, vendor_gstin, category, created_at, updated_at)
VALUES`;

const OWNER_ID = "'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid";

function escapeSql(str) {
  if (str === null || str === undefined || str === 'NULL') return 'NULL';
  return str;
}

function splitTopLevelValues(text) {
  const vals = [];
  let buf = '';
  let depth = 0;
  let bdepth = 0;
  let inStr = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\'' && (i === 0 || text[i - 1] !== '\\')) {
      inStr = !inStr;
      buf += ch;
      continue;
    }
    if (inStr) {
      buf += ch;
      continue;
    }
    if (ch === '(') {
      depth++;
      buf += ch;
    } else if (ch === ')') {
      depth--;
      buf += ch;
    } else if (ch === '[') {
      bdepth++;
      buf += ch;
    } else if (ch === ']') {
      bdepth--;
      buf += ch;
    } else if (ch === ',' && depth === 0 && bdepth === 0) {
      vals.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) vals.push(buf.trim());
  return vals;
}

const valuesIdx = raw.indexOf('VALUES');
const afterValues = raw.substring(valuesIdx + 6);

const rowStrs = [];
let depth = 0;
let inStr = false;
let current = '';

for (let i = 0; i < afterValues.length; i++) {
  const ch = afterValues[i];
  if (ch === '\'' && (i === 0 || afterValues[i - 1] !== '\\')) {
    inStr = !inStr;
    if (depth > 0) current += ch;
    continue;
  }
  if (inStr) {
    if (depth > 0) current += ch;
    continue;
  }
  if (ch === '(') {
    if (depth === 0) current = '';
    depth++;
    current += ch;
  } else if (ch === ')') {
    depth--;
    if (depth === 0) {
      current += ch;
      rowStrs.push(current);
      current = '';
    } else {
      current += ch;
    }
  } else if (depth > 0) {
    current += ch;
  }
}

const filtered = rowStrs.filter(s => /^\s*\(/.test(s));

const transformed = filtered.map((row, idx) => {
  const inner = row.substring(1, row.length - 1);
  const vals = splitTopLevelValues(inner);

  if (vals.length < 10) {
    console.error(`Row ${idx + 1}: expected 10 values, got ${vals.length}`);
    return `  -- ERROR row ${idx + 1}: ${vals.length} values`;
  }

  // Google Sheet col order: id, client_name(drop), client_ref_id, vendor, amount, tax_amount, invoice_date, status, invoice_no, vendor_gstin, category
  const id              = escapeSql(vals[0]);
  // vals[1] = client_name - dropped
  const client_ref_id   = escapeSql(vals[2]);
  const vendor          = vals[3];
  const amount          = vals[4];
  const tax_amount      = vals[5];
  const invoice_date    = escapeSql(vals[6]);
  const status          = vals[7];
  const invoice_no      = vals[8];
  const vendor_gstin    = vals[9];
  const category        = vals[10];

  // Calculate total = amount + tax_amount (round to integers per schema)
  const amountInt = amount === 'NULL' ? 0 : Math.round(parseFloat(amount));
  const taxInt = tax_amount === 'NULL' ? 0 : Math.round(parseFloat(tax_amount));
  const total = amountInt + taxInt;

  const newVals = [
    id,                  // id
    OWNER_ID,            // owner_id
    client_ref_id,       // client_id FK (nullable)
    invoice_no,          // invoice_no
    invoice_date,        // date (from invoice_date)
    String(amountInt),   // amount (integer)
    String(taxInt),      // tax_amount (integer)
    String(total),       // total
    status,              // status
    vendor,              // vendor
    vendor_gstin,        // vendor_gstin
    category,            // category
    'now()',             // created_at
    'now()',             // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);