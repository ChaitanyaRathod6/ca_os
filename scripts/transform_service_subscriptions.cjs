const fs = require('fs');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 021_reset_service_subscriptions.sql
-- Drop old service_subscriptions table and recreate with data from Google Sheets export
-- App uses serviceSubscriptions store, FK_NAME_RESOLVE on client_id -> client
-- Google Sheet 'service' -> 'service_name' (SNAKE_TO_CAMEL maps service_name -> service)
-- client_id as integer in Google Sheet -> TEXT FK in app
-- Added payment_status and auto_renew columns

DROP TABLE IF EXISTS service_subscriptions CASCADE;

CREATE TABLE service_subscriptions (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES clients(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  price INTEGER DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'active',
  payment_status TEXT DEFAULT 'Paid',
  auto_renew BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_subscriptions_owner ON service_subscriptions(owner_id);
CREATE INDEX idx_subscriptions_client ON service_subscriptions(client_id);

ALTER TABLE service_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_service_subscriptions" ON service_subscriptions
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_service_subscriptions" ON service_subscriptions
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_service_subscriptions" ON service_subscriptions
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

ALTER TABLE service_subscriptions REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE service_subscriptions;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_service_subscriptions BEFORE UPDATE ON service_subscriptions FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

`;

const INSERT_COLS =
`INSERT INTO service_subscriptions
  (id, owner_id, client_id, service_name, price, start_date, end_date, status, payment_status, auto_renew, created_at, updated_at)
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

  // Google Sheet col order: id, client, client_id, service, price, start_date, end_date, status, payment_status, auto_renew
  const id             = vals[0];
  // vals[1] = client name - dropped (FK resolve handles it)
  const client_id_int  = vals[2]; // integer, cast to text for FK
  const service        = vals[3]; // becomes service_name
  const price          = vals[4];
  const start_date     = escapeSql(vals[5]);
  const end_date       = escapeSql(vals[6]);
  const status         = vals[7];
  const payment_status = vals[8];
  const auto_renew     = vals[9];

  const client_id_value = (client_id_int !== 'NULL' && client_id_int !== 'null') ? `'${client_id_int}'` : 'NULL';

  const newVals = [
    id,                   // id (TEXT, keep as-is)
    OWNER_ID,             // owner_id
    client_id_value,      // client_id FK (from integer)
    service,              // service_name (from service)
    price,                // price
    start_date,           // start_date
    end_date,             // end_date
    status,               // status
    payment_status,       // payment_status
    auto_renew,           // auto_renew
    'now()',              // created_at
    'now()',              // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);