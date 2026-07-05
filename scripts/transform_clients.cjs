const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 010_reset_clients.sql
-- Drop old clients table and recreate with corrected column names matching app expectations
-- Data from Google Sheets export, mapped to Supabase schema

DROP TABLE IF EXISTS clients CASCADE;

CREATE TABLE clients (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  firm_name TEXT NOT NULL,
  gstin TEXT,
  pan TEXT,
  contact_name TEXT DEFAULT '',
  phone TEXT,
  email TEXT,
  address TEXT,
  services TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'active',
  next_deadline DATE,
  open_notices INTEGER DEFAULT 0,
  tally_status TEXT DEFAULT 'disconnected',
  assigned_to TEXT,
  turnover_display TEXT,
  turnover_cr NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_clients_owner ON clients(owner_id);
CREATE INDEX idx_clients_status ON clients(status);

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_clients" ON clients
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_clients" ON clients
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

`;

const INSERT_COLS =
`INSERT INTO clients
  (id, owner_id, firm_name, gstin, pan, contact_name, phone, email, address, services, status, next_deadline, open_notices, tally_status, assigned_to, turnover_display, turnover_cr, created_at, updated_at)
VALUES`;

function splitTopLevelValues(text) {
  // text is inside outer parens. Split on commas not inside nested () or [] or strings.
  const vals = [];
  let buf = '';
  let depth = 0;  // ()
  let bdepth = 0; // []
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

const OWNER_ID = "'e668a5b4-2649-47fd-8b47-a2f569fac702'::uuid";

const valuesIdx = raw.indexOf('VALUES');
const afterValues = raw.substring(valuesIdx + 6);

// Find all top-level row groups: ( ... )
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

// Filter to only actual value rows (start with '(' after potential whitespace)
const filtered = rowStrs.filter(s => /^\s*\(/.test(s));

const transformed = filtered.map((row, idx) => {
  const inner = row.substring(1, row.length - 1); // strip outer ()
  const vals = splitTopLevelValues(inner);

  if (vals.length < 16) {
    console.error(`Row ${idx + 1}: expected 16 values, got ${vals.length}`);
    return `  -- ERROR row ${idx + 1}: ${vals.length} values`;
  }

  const id               = vals[0];
  const firm_name        = vals[1];  // was "name"
  const gstin            = vals[2];
  const pan              = vals[3];
  const next_deadline    = vals[4];
  const open_notices     = vals[5];
  const services         = vals[6];
  const tally_status     = vals[7];
  const phone            = vals[8];  // was "owner_phone"
  const email            = vals[9];
  const address          = vals[10];
  const turnover_display = vals[11];
  const turnover_cr      = vals[12];
  const created_at       = vals[13];
  const updated_at       = vals[14];
  const assigned_to      = vals[15];

  const newVals = [
    id,               // id
    OWNER_ID,         // owner_id
    firm_name,        // firm_name
    gstin,            // gstin
    pan,              // pan
    "''",             // contact_name
    phone,            // phone
    email,            // email
    address,          // address
    services,         // services
    "'active'",       // status
    next_deadline,    // next_deadline
    open_notices,     // open_notices
    tally_status,     // tally_status
    assigned_to,      // assigned_to
    turnover_display, // turnover_display
    turnover_cr,      // turnover_cr
    created_at,       // created_at
    updated_at,       // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);