const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = '-- 028_create_dashboard_stats.sql\n-- Create dashboard_stats table with snapshot data from Google Sheets export\n-- App does NOT consume this table (uses Google Sheets for system_health heartbeat)\n\nDROP TABLE IF EXISTS dashboard_stats CASCADE;\n\nCREATE TABLE dashboard_stats (\n  id TEXT PRIMARY KEY,\n  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,\n  timestamp TIMESTAMPTZ NOT NULL,\n  total_clients INTEGER NOT NULL DEFAULT 0,\n  active_clients INTEGER NOT NULL DEFAULT 0,\n  overdue_compliance INTEGER NOT NULL DEFAULT 0,\n  pending_documents INTEGER NOT NULL DEFAULT 0,\n  open_notices INTEGER NOT NULL DEFAULT 0,\n  last_refreshed TIMESTAMPTZ NOT NULL,\n  type TEXT NOT NULL DEFAULT \'dashboard_stats\',\n  created_at TIMESTAMPTZ DEFAULT now(),\n  updated_at TIMESTAMPTZ DEFAULT now()\n);\n\nALTER TABLE dashboard_stats ENABLE ROW LEVEL SECURITY;\n\nCREATE POLICY "owner_all_dashboard_stats" ON dashboard_stats\n  FOR ALL USING (auth.uid() = owner_id)\n  WITH CHECK (auth.uid() = owner_id);\n\nCREATE POLICY "staff_select_dashboard_stats" ON dashboard_stats\n  FOR SELECT USING (\n    auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\' IS NOT NULL\n    AND (auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\')::uuid = owner_id\n  );\n\nCREATE POLICY "manager_all_dashboard_stats" ON dashboard_stats\n  FOR ALL USING (\n    auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\' IS NOT NULL\n    AND (auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\')::uuid = owner_id\n    AND COALESCE(auth.jwt() -> \'user_metadata\' ->> \'role\', \'staff\') IN (\'manager\', \'owner\')\n  )\n  WITH CHECK (\n    auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\' IS NOT NULL\n    AND (auth.jwt() -> \'user_metadata\' ->> \'firm_owner_id\')::uuid = owner_id\n    AND COALESCE(auth.jwt() -> \'user_metadata\' ->> \'role\', \'staff\') IN (\'manager\', \'owner\')\n  );\n\nALTER TABLE dashboard_stats REPLICA IDENTITY FULL;\n\nDO $$\nBEGIN\n  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = \'supabase_realtime\') THEN\n    ALTER PUBLICATION supabase_realtime ADD TABLE dashboard_stats;\n  END IF;\nEND;\n$$;\n\nCREATE TRIGGER set_updated_at_dashboard_stats BEFORE UPDATE ON dashboard_stats FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();\n\n';

const INSERT_COLS = 'INSERT INTO dashboard_stats\n  (id, owner_id, timestamp, total_clients, active_clients, overdue_compliance, pending_documents, open_notices, last_refreshed, type, created_at, updated_at)\nVALUES';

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
  if (vals.length < 9) { console.error('Row ' + (idx + 1) + ': expected 9 values, got ' + vals.length); return '  -- ERROR row ' + (idx + 1); }

  const origId = parseInt(vals[0]) || 0;
  const timestamp = escapeSql(vals[1]);
  const total_clients = parseInt(vals[2]) || 0;
  const active_clients = parseInt(vals[3]) || 0;
  const overdue_compliance = parseInt(vals[4]) || 0;
  const pending_documents = parseInt(vals[5]) || 0;
  const open_notices = parseInt(vals[6]) || 0;
  const last_refreshed = escapeSql(vals[7]);
  const type = vals[8];

  const newId = 'ds' + origId;
  const quotedId = '\'' + newId + '\'';
  const newVals = [quotedId, OWNER_ID, timestamp, total_clients, active_clients, overdue_compliance, pending_documents, open_notices, last_refreshed, type, 'now()', 'now()'];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';
fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);