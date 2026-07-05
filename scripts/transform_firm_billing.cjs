const fs = require('fs');
const crypto = require('crypto');

const raw = fs.readFileSync(process.argv[2], 'utf8');

const header = `-- 019_reset_firm_billing.sql
-- Drop old firm_billing table and recreate with data from Google Sheets export
-- App uses firmBilling store key, reads plan/cost_per_credit/billing_month/period
-- Google Sheet col 'month' mapped to 'billing_month' (app copies to 'period' via normalizeRow)

DROP TABLE IF EXISTS firm_billing CASCADE;

CREATE TABLE firm_billing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  billing_month TEXT,
  credits_used INTEGER DEFAULT 0,
  credits_total INTEGER DEFAULT 0,
  billed_amount INTEGER DEFAULT 0,
  rate_per_credit INTEGER DEFAULT 0,
  plan TEXT DEFAULT 'Professional',
  cost_per_credit INTEGER DEFAULT 0,
  invoice_no TEXT,
  status TEXT DEFAULT 'pending',
  payment_date DATE,
  payment_mode TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_firm_billing_owner ON firm_billing(owner_id);

ALTER TABLE firm_billing ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_all_firm_billing" ON firm_billing
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "staff_select_firm_billing" ON firm_billing
  FOR SELECT USING (
    auth.jwt() -> 'user_metadata' ->> 'firm_owner_id' IS NOT NULL
    AND (auth.jwt() -> 'user_metadata' ->> 'firm_owner_id')::uuid = owner_id
  );

CREATE POLICY "manager_all_firm_billing" ON firm_billing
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

ALTER TABLE firm_billing REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE firm_billing;
  END IF;
END;
$$;

CREATE TRIGGER set_updated_at_firm_billing BEFORE UPDATE ON firm_billing FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

`;

const INSERT_COLS =
`INSERT INTO firm_billing
  (id, owner_id, billing_month, credits_used, credits_total, billed_amount, rate_per_credit, plan, cost_per_credit, invoice_no, status, payment_date, payment_mode, created_at, updated_at)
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

  // Google Sheet col order: month, credits_used, credits_total, billed_amount, status, invoice_no, plan, rate_per_credit, payment_date, payment_mode
  const month           = vals[0];
  const credits_used    = vals[1];
  const credits_total   = vals[2];
  const billed_amount   = vals[3];
  const status          = vals[4];
  const invoice_no      = vals[5];
  const plan            = vals[6];
  const rate_per_credit = vals[7];
  const payment_date    = escapeSql(vals[8]);
  const payment_mode    = vals[9];

  const newId = crypto.randomUUID();

  const newVals = [
    `'${newId}'::uuid`,  // id
    OWNER_ID,             // owner_id
    month,                // billing_month (from month)
    credits_used,         // credits_used
    credits_total,        // credits_total
    billed_amount,        // billed_amount
    rate_per_credit,      // rate_per_credit
    plan,                 // plan (app reads from SettingsPage)
    '0',                  // cost_per_credit (not in Google Sheet, default 0)
    invoice_no,           // invoice_no
    status,               // status
    payment_date,         // payment_date
    payment_mode,         // payment_mode
    'now()',              // created_at
    'now()',              // updated_at
  ];

  const sep = idx === 0 ? '\n  ' : ',\n  ';
  return sep + '(' + newVals.join(', ') + ')';
});

const output = header + INSERT_COLS + transformed.join('') + ';\n';

fs.writeFileSync(process.argv[3], output);
console.log('Input rows:', filtered.length, 'Output rows:', transformed.filter(r => !r.startsWith('  --')).length);