const fs = require('fs');
const crypto = require('crypto');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 022_reset_audit_log.sql
-- Drop old audit_log table and recreate with data from Google Sheets export
-- App uses auditLog store, realtime subscription
-- performed_by -> user (app reads 'user' for display)
-- old_value/new_value stored as TEXT (app schema has JSONB but Google Sheet has text)
-- Added entity_name column (app writes/reads it)

DROP TABLE IF EXISTS audit_log CASCADE;

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ DEFAULT now(),
  workflow_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  entity_name TEXT,
  old_value TEXT,
  new_value TEXT,
  "user" TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_audit_log_owner ON audit_log(owner_id);
CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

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

ALTER TABLE audit_log REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE audit_log;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_audit_log BEFORE UPDATE ON audit_log FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

`;

const INSERT_COLS =
`INSERT INTO audit_log
  (id, owner_id, timestamp, workflow_id, action, entity_type, entity_id, entity_name, old_value, new_value, "user", created_at)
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

  if (vals.length < 8) {
    console.error(`Row ${idx + 1}: expected 8 values, got ${vals.length}`);
    return `  -- ERROR row ${idx + 1}: ${vals.length} values`;
  }

  // Google Sheet col order: timestamp, workflow_id, action, entity_type, entity_id, old_value, new_value, performed_by
  const timestamp      = vals[0];
  const workflow_id    = vals[1];
  const action         = vals[2];
  const entity_type    = vals[3];
  const entity_id      = vals[4];
  const old_value      = vals[5];
  const new_value      = vals[6];
  const performed_by   = vals[7];

  const newId = crypto.randomUUID();

  const newVals = [
    `'${newId}'::uuid`,  // id
    OWNER_ID,             // owner_id
    timestamp,            // timestamp
    workflow_id,          // workflow_id
    action,               // action
    entity_type,          // entity_type
    entity_id,            // entity_id
    'NULL',               // entity_name (not in Google Sheet)
    old_value,            // old_value
    new_value,            // new_value
    performed_by,         // "user" (from performed_by)
    'now()',              // created_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);