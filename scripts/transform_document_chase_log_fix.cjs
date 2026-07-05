const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 024_fix_document_chase_log.sql
-- Drop old document_chase_log (wrong schema from 014) and recreate with correct schema
-- App writes: { id, document_id, action, timestamp, channel, message, response }
-- OLD schema matches what the app actually uses (DocumentsPage.jsx:54-62)

DROP TABLE IF EXISTS document_chase_log CASCADE;

CREATE TABLE document_chase_log (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL,
  action TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  channel TEXT NOT NULL,
  message TEXT,
  response TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_doc_chase_doc_id ON document_chase_log(document_id);

ALTER TABLE document_chase_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_document_chase_log" ON document_chase_log
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_document_chase_log" ON document_chase_log
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_document_chase_log" ON document_chase_log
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

ALTER TABLE document_chase_log REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE document_chase_log;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_doc_chase_log BEFORE UPDATE ON document_chase_log FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

`;

const INSERT_COLS =
`INSERT INTO document_chase_log
  (id, owner_id, document_id, action, timestamp, channel, message, response, created_at, updated_at)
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

  if (vals.length < 6) {
    console.error('Row ' + (idx + 1) + ': expected 6+ values, got ' + vals.length);
    return '  -- ERROR row ' + (idx + 1) + ': ' + vals.length + ' values';
  }

  // Input: document_id, action, timestamp, channel, message, response
  const document_id = vals[0];
  const action       = vals[1];
  const timestamp    = escapeSql(vals[2]);
  const channel      = vals[3];
  const message      = vals[4];
  const response     = vals[5];

  const newId = 'dcl' + (idx + 1);
  const quotedId = '\'' + newId + '\'';

  const newVals = [
    quotedId,            // id
    OWNER_ID,            // owner_id
    document_id,         // document_id
    action,              // action
    timestamp,           // timestamp
    channel,             // channel
    message,             // message
    response,            // response
    'now()',             // created_at
    'now()',             // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);