const fs = require('fs');
const crypto = require('crypto');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 017_reset_regulatory_updates.sql
-- Drop old regulatory_updates table and recreate with corrected column names matching app expectations
-- Data from Google Sheets export, mapped to Supabase schema
-- No client_id FK since regulatoryUpdates is NOT in FK_NAME_RESOLVE
-- update_date renamed to published_date for SNAKE_TO_CAMEL_MAP (published_date -> date)
-- Fresh UUIDs generated per row (original source_id kept for reference)

DROP TABLE IF EXISTS regulatory_updates CASCADE;

CREATE TABLE regulatory_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id TEXT,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tag TEXT,
  published_date DATE,
  title TEXT NOT NULL,
  summary TEXT,
  affected_clients INTEGER DEFAULT 0,
  source TEXT,
  reference_no TEXT,
  analysis_report TEXT,
  analysis_filename TEXT,
  is_broadcasted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE regulatory_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_regulatory_updates" ON regulatory_updates
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_regulatory_updates" ON regulatory_updates
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_regulatory_updates" ON regulatory_updates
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

ALTER TABLE regulatory_updates REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE regulatory_updates;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_regulatory_updates BEFORE UPDATE ON regulatory_updates FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

`;

const INSERT_COLS =
`INSERT INTO regulatory_updates
  (id, source_id, owner_id, tag, published_date, title, summary, affected_clients, source, reference_no, analysis_report, analysis_filename, is_broadcasted, created_at, updated_at)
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

  // Google Sheet col order: source_id, tag, update_date, title, summary, affected_clients, source, reference_no, analysis_report, analysis_filename
  const source_id        = escapeSql(vals[0]);
  const tag              = vals[1];
  const update_date      = escapeSql(vals[2]);
  const title            = vals[3];
  const summary          = vals[4];
  const affected_clients = vals[5];
  const source           = vals[6];
  const reference_no     = vals[7];
  const analysis_report  = vals[8];
  const analysis_filename = vals[9];

  const newId = crypto.randomUUID();

  const newVals = [
    `'${newId}'::uuid`,  // id (fresh UUID)
    source_id,            // source_id (original non-unique id)
    OWNER_ID,             // owner_id
    tag,                  // tag
    update_date,          // published_date (from update_date in Google Sheet)
    title,                // title
    summary,              // summary
    affected_clients,     // affected_clients
    source,               // source
    reference_no,         // reference_no
    analysis_report,      // analysis_report
    analysis_filename,    // analysis_filename
    'FALSE',              // is_broadcasted
    'now()',              // created_at
    'now()',              // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);