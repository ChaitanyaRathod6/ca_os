const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 013_reset_notices.sql
-- Drop old notices table and recreate with corrected column names matching app expectations
-- Data from Google Sheets export, mapped to Supabase schema

DROP TABLE IF EXISTS notices CASCADE;

CREATE TABLE notices (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  department TEXT NOT NULL,
  section TEXT,
  notice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  status TEXT DEFAULT 'pending',
  priority TEXT DEFAULT 'medium',
  description TEXT,
  assigned_to TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notices_client ON notices(client_id);
CREATE INDEX idx_notices_due ON notices(due_date);
CREATE INDEX idx_notices_status ON notices(status);

ALTER TABLE notices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_notices" ON notices
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_notices" ON notices
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_notices" ON notices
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

ALTER TABLE notices REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE notices;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_notices BEFORE UPDATE ON notices FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

`;

const INSERT_COLS =
`INSERT INTO notices
  (id, owner_id, client_id, department, section, notice_date, due_date, status, priority, description, assigned_to, created_at, updated_at)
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

  // Google Sheet col order: id, client_name, client_ref_id, notice_type, section, due_date, status, details, received_date, assigned_to, priority
  const id            = escapeSql(vals[0]);  // n1-n50
  // vals[1] = client_name - dropped
  const client_ref_id = escapeSql(vals[2]);  // client_id FK
  const notice_type   = vals[3];             // department
  const section       = vals[4];             // section
  const due_date      = escapeSql(vals[5]);  // due_date
  const status        = vals[6];             // status
  const details       = vals[7];             // description
  const received_date = escapeSql(vals[8]);  // notice_date
  const assigned_to   = vals[9];             // assigned_to
  const priority      = vals[10];            // priority

  const newVals = [
    id,                  // id
    OWNER_ID,            // owner_id
    client_ref_id,       // client_id (from client_ref_id)
    notice_type,         // department (from notice_type)
    section,             // section
    received_date,       // notice_date (from received_date)
    due_date,            // due_date
    status,              // status
    priority,            // priority
    details,             // description (from details)
    assigned_to,         // assigned_to
    'now()',             // created_at
    'now()',             // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);