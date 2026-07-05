const fs = require('fs');
const crypto = require('crypto');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 023_reset_billing_ledger.sql
-- Drop old billing_ledger table and recreate with data from Google Sheets export
-- App uses billingLedger store, FK_NAME_RESOLVE on client_id -> client
-- client_id as integer in Google Sheet -> TEXT FK in app
-- amounts rounded to INTEGER (app schema uses INTEGER)

DROP TABLE IF EXISTS billing_ledger CASCADE;

CREATE TABLE billing_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  invoice_no TEXT,
  amount INTEGER DEFAULT 0,
  tax INTEGER DEFAULT 0,
  total INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',
  sent_date DATE,
  paid_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_billing_ledger_owner ON billing_ledger(owner_id);
CREATE INDEX idx_billing_ledger_client ON billing_ledger(client_id);
CREATE INDEX idx_billing_ledger_status ON billing_ledger(status);

ALTER TABLE billing_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_billing_ledger" ON billing_ledger
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_billing_ledger" ON billing_ledger
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_billing_ledger" ON billing_ledger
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

ALTER TABLE billing_ledger REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE billing_ledger;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_billing_ledger BEFORE UPDATE ON billing_ledger FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

`;

const INSERT_COLS =
`INSERT INTO billing_ledger
  (id, owner_id, client_id, month, invoice_no, amount, tax, total, status, sent_date, paid_date, created_at, updated_at)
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

function normalizeStatus(s) {
  const raw = s.replace(/^'|'$/g, '').trim().toLowerCase();
  const map = { paid: 'paid', overdue: 'overdue', unpaid: 'pending', pending: 'pending', sent: 'sent' };
  const result = map[raw] || 'pending';
  return `'${result}'`;
}

const transformed = filtered.map((row, idx) => {
  const inner = row.substring(1, row.length - 1);
  const vals = splitTopLevelValues(inner);

  if (vals.length < 9) {
    console.error(`Row ${idx + 1}: expected 9 values, got ${vals.length}`);
    return `  -- ERROR row ${idx + 1}: ${vals.length} values`;
  }

  // Google Sheet col order: client_id, month, invoice_no, amount, tax, total, status, sent_date, paid_date
  const client_id_int = vals[0];
  const month         = vals[1];
  const invoice_no    = vals[2];
  const amount        = vals[3];
  const tax           = vals[4];
  const total         = vals[5];
  const status        = vals[6];
  const sent_date     = escapeSql(vals[7]);
  const paid_date     = escapeSql(vals[8]);

  const amountInt = amount === 'NULL' ? 0 : Math.round(parseFloat(amount));
  const taxInt = tax === 'NULL' ? 0 : Math.round(parseFloat(tax));
  const totalInt = total === 'NULL' ? 0 : Math.round(parseFloat(total));
  const client_id_value = (client_id_int !== 'NULL' && client_id_int !== 'null') ? `'${client_id_int}'` : 'NULL';

  const newId = crypto.randomUUID();

  const newVals = [
    `'${newId}'::uuid`,  // id
    OWNER_ID,             // owner_id
    client_id_value,      // client_id FK (from integer)
    month,                // month
    invoice_no,           // invoice_no
    String(amountInt),    // amount (integer)
    String(taxInt),       // tax (integer)
    String(totalInt),     // total (integer)
    normalizeStatus(status.replace(/^'|'$/g, '')), // status
    sent_date,            // sent_date
    paid_date,            // paid_date
    'now()',              // created_at
    'now()',              // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);