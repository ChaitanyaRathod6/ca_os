const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 015_reset_mis_reports.sql
-- Drop old mis_reports table and recreate with data from Google Sheets export
-- C001-C010 are placeholder client IDs not in real clients table - insert them first
-- 'client' TEXT column stores client name directly (misReports not in FK_NAME_RESOLVE)

DROP TABLE IF EXISTS mis_reports CASCADE;

CREATE TABLE mis_reports (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  client TEXT,
  month TEXT NOT NULL,
  status TEXT DEFAULT 'generated',
  generated_at DATE,
  highlights TEXT[] DEFAULT '{}',
  sent_to TEXT,
  opened BOOLEAN DEFAULT false,
  file_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_mis_owner ON mis_reports(owner_id);
CREATE INDEX idx_mis_client ON mis_reports(client_id);

ALTER TABLE mis_reports ENABLE ROW LEVEL SECURITY;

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

ALTER TABLE mis_reports REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE mis_reports;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_mis_reports BEFORE UPDATE ON mis_reports FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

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
`INSERT INTO mis_reports
  (id, owner_id, client_id, client, month, status, generated_at, highlights, sent_to, opened, created_at, updated_at)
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

  if (vals.length < 9) {
    console.error(`Row ${idx + 1}: expected 9 values, got ${vals.length}`);
    return `  -- ERROR row ${idx + 1}: ${vals.length} values`;
  }

  // Google Sheet col order: id, client_name, client_ref_id, period, status, generated_date, highlights, sent_to, opened, created_at
  const id              = escapeSql(vals[0]);
  const client_name     = vals[1];           // stored as 'client' text column
  const client_ref_id   = escapeSql(vals[2]); // client_id FK
  const period           = vals[3];           // → month
  const status           = vals[4];
  const generated_date   = escapeSql(vals[5]); // → generated_at
  const highlights       = vals[6];           // ARRAY[...]::text[]
  const sent_to          = vals[7];
  const opened           = vals[8];           // boolean
  const created_at       = escapeSql(vals[9]);

  const newVals = [
    id,                  // id
    OWNER_ID,            // owner_id
    client_ref_id,       // client_id FK (C001-C010)
    client_name,         // client TEXT (direct name, no FK resolve needed)
    period,              // month (from period, app maps month→period)
    status,              // status
    generated_date,      // generated_at (from generated_date, app maps generated_at→generatedDate)
    highlights,          // highlights
    sent_to,             // sent_to
    opened,              // opened
    created_at,          // created_at
    'now()',             // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);