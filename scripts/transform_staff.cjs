const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = '-- 027_reset_staff.sql\n-- Drop old staff table and recreate with data from Google Sheets (staff_users block)\n-- Dedup: keep both parth@gmail.com rows (manager + staff roles)\n-- App expects: email, role, permissions, added_at, updated_at\n\nDROP TABLE IF EXISTS staff CASCADE;\n\nCREATE TABLE staff (\n  id TEXT PRIMARY KEY,\n  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,\n  email TEXT NOT NULL,\n  role TEXT NOT NULL,\n  permissions TEXT NOT NULL,\n  added_at TIMESTAMPTZ NOT NULL,\n  updated_at TIMESTAMPTZ NOT NULL,\n  created_at TIMESTAMPTZ DEFAULT now(),\n  updated_record_at TIMESTAMPTZ DEFAULT now()\n);\n\nCREATE INDEX idx_staff_email ON staff(email);\n\nALTER TABLE staff ENABLE ROW LEVEL SECURITY;\n\nCREATE POLICY "owner_all_staff" ON staff\n  FOR ALL USING (auth.uid() = owner_id)\n  WITH CHECK (auth.uid() = owner_id);\n\nCREATE POLICY "staff_select_staff" ON staff\n  FOR SELECT USING (\n    auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\' IS NOT NULL\n    AND (auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\')::uuid = owner_id\n  );\n\nCREATE POLICY "manager_all_staff" ON staff\n  FOR ALL USING (\n    auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\' IS NOT NULL\n    AND (auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\')::uuid = owner_id\n    AND COALESCE(auth.jwt() -> \'user_metadata\' ->> \'role\', \'staff\') IN (\'manager\', \'owner\')\n  )\n  WITH CHECK (\n    auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\' IS NOT NULL\n    AND (auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\')::uuid = owner_id\n    AND COALESCE(auth.jwt() -> \'user_metadata\' ->> \'role\', \'staff\') IN (\'manager\', \'owner\')\n  );\n\nALTER TABLE staff REPLICA IDENTITY FULL;\n\nDO $$\nBEGIN\n  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = \'supabase_realtime\') THEN\n    ALTER PUBLICATION supabase_realtime ADD TABLE staff;\n  END IF;\nEND;\n$$;\n\nCREATE TRIGGER set_updated_at_staff BEFORE UPDATE ON staff FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();\n\n';

const INSERT_COLS = 'INSERT INTO staff\n  (id, owner_id, email, role, permissions, added_at, updated_at, created_at, updated_record_at)\nVALUES';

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

const valuesIdx = raw.indexOf('VALUES');
const afterValues = raw.substring(valuesIdx + 6);

const rowStrs = [];
let depth = 0, inStr = false, current = '';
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

const transformed = filtered.map((row, idx) => {
  const inner = row.substring(1, row.length - 1);
  const vals = splitTopLevelValues(inner);
  if (vals.length < 5) { console.error('Row ' + (idx + 1) + ': expected 5 values, got ' + vals.length); return '  -- ERROR row ' + (idx + 1); }

  const email = vals[0], role = vals[1], permissions = vals[2];
  const added_at = escapeSql(vals[3]), updated_at = escapeSql(vals[4]);

  const newId = 'st' + (idx + 1);
  const quotedId = '\'' + newId + '\'';
  const newVals = [quotedId, OWNER_ID, email, role, permissions, added_at, updated_at, 'now()', 'now()'];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';
fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);