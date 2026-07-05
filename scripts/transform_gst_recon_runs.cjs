const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

// Client name → client_id mapping (from 010_reset_clients.sql)
const CLIENT_NAME_TO_ID = {
  'Bhavna Pillai Trading Co': '31',
  'Anil Patel Exporters': '4',
  'Alok Chauhan Trading Co': '26',
  'Pradeep Pillai Services': '24',
  'Neha Patel Exporters': '16',
  'Ritu Bhatia LLP': '3',
  'Rashmi Das Services': '34',
  'Manohar Sharma Agencies': '6',
  'Ruchi Choudhury Exporters': '2',
  'Pradeep Naidu Services': '25',
  'Kunal Kohli Industries': '11',
  'Madhu Shetty Traders': '9',
  'Shweta Bhatia Industries': '49',
  'Anil Kohli Exporters': '10',
  'Sanjay Reddy & Sons': '27',
  'Rohit Malhotra & Sons': '1',
};

const header = `-- 020_reset_gst_recon_runs.sql
-- Drop old gst_recon_runs table and recreate with data from Google Sheets export
-- App uses gstReconRuns store, FK_NAME_RESOLVE on client_id -> client
-- Client names resolved to client_id using clients table mapping
-- Added missing_in_portal column (app writes it)

DROP TABLE IF EXISTS gst_recon_runs CASCADE;

CREATE TABLE gst_recon_runs (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  period TEXT,
  run_date TIMESTAMPTZ DEFAULT now(),
  status TEXT DEFAULT 'pending',
  matched_count INTEGER DEFAULT 0,
  mismatched_count INTEGER DEFAULT 0,
  gstr2b_count INTEGER DEFAULT 0,
  books_count INTEGER DEFAULT 0,
  itc_at_risk INTEGER DEFAULT 0,
  duration_sec INTEGER DEFAULT 0,
  missing_in_portal INTEGER DEFAULT 0,
  triggered_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_gst_recon_owner ON gst_recon_runs(owner_id);
CREATE INDEX idx_gst_recon_client ON gst_recon_runs(client_id);

ALTER TABLE gst_recon_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_gst_recon_runs" ON gst_recon_runs
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_gst_recon_runs" ON gst_recon_runs
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_gst_recon_runs" ON gst_recon_runs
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

ALTER TABLE gst_recon_runs REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE gst_recon_runs;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_gst_recon_runs BEFORE UPDATE ON gst_recon_runs FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

`;

const INSERT_COLS =
`INSERT INTO gst_recon_runs
  (id, owner_id, client_id, period, run_date, status, matched_count, mismatched_count, gstr2b_count, books_count, itc_at_risk, duration_sec, missing_in_portal, triggered_by, created_at)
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

  if (vals.length < 11) {
    console.error(`Row ${idx + 1}: expected 11 values, got ${vals.length}`);
    return `  -- ERROR row ${idx + 1}: ${vals.length} values`;
  }

  // Google Sheet col order: id, client, period, itc_at_risk, matched_count, mismatched_count, status, run_date, gstr2b_count, books_count, duration_sec, triggered_by
  const id              = vals[0];
  const client_name     = vals[1].replace(/^'|'$/g, '');
  const period          = vals[2];
  const itc_at_risk     = vals[3];
  const matched_count   = vals[4];
  const mismatched_count = vals[5];
  const status          = vals[6];
  const run_date        = vals[7];
  const gstr2b_count    = vals[8];
  const books_count     = vals[9];
  const duration_sec    = vals[10];
  const triggered_by    = vals.length > 11 ? vals[11] : 'NULL';

  const resolvedId = CLIENT_NAME_TO_ID[client_name];
  if (!resolvedId) {
    console.error(`Row ${idx + 1}: unknown client '${client_name}'`);
  }
  const client_id_str = resolvedId ? `'${resolvedId}'` : 'NULL';

  const newVals = [
    id,                  // id (TEXT, keep as-is)
    OWNER_ID,            // owner_id
    client_id_str,       // client_id FK (from name resolution)
    period,              // period (app overwrites with run_date via normalizeRow)
    run_date,            // run_date
    status,              // status
    matched_count,       // matched_count
    mismatched_count,    // mismatched_count
    gstr2b_count,        // gstr2b_count
    books_count,         // books_count
    itc_at_risk,         // itc_at_risk
    duration_sec,        // duration_sec
    '0',                 // missing_in_portal (default 0)
    triggered_by,        // triggered_by
    'now()',             // created_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);