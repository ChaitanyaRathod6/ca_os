import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const SPREADSHEET_PUB_ID = "2PACX-1vTtVaSSZdpW_ti6Mz9jNqxM8DJK8RaaxjejxxMOU68ZQOzDlgbile5cub_mn2uK65cmwn8Vya2pd2MS";

const SHEET_GIDS: Record<string, string> = {
  clients:              "501268765",
  compliance:           "397389916",
  notices:              "664138993",
  documents:            "1432980608",
  misReports:           "1136148940",
  invoices:             "97546527",
  regulatoryUpdates:    "672189500",
  firmSettings:         "1952093758",
  firmBilling:          "110651398",
  gstReconRuns:         "834894622",
  serviceSubscriptions: "1913334534",
  auditLog:             "1475005181",
  billingLedger:        "984565601",
  documentChaseLog:     "208131635",
  gstReconDetails:      "436570491",
  noticeResponseLog:    "1068549989",
};

interface SheetRow {
  [key: string]: string | number | boolean | null;
}

const SPREADSHEET_ID = "1_SfnQkdAIuNFMGJTi4I0pHdfA4EwaDIb3XZpZYe-9M0";

async function fetchSheetData(sheetName: string, gid: string): Promise<SheetRow[]> {
  const urls = [
    `https://docs.google.com/spreadsheets/d/e/${SPREADSHEET_PUB_ID}/pub?gid=${gid}&single=true&output=csv`,
    `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=csv&gid=${gid}`,
  ];

  for (const url of urls) {
    try {
      console.log(`[sheet-sync] Fetching ${sheetName} → ${url.substring(0, 100)}...`);
      const res = await fetch(url);
      console.log(`[sheet-sync] ${sheetName} → HTTP ${res.status}, content-length: ${res.headers.get("content-length") || "unknown"}`);
      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        console.error(`[sheet-sync] ${sheetName} bad response: ${res.status} ${res.statusText} — ${errBody.substring(0, 200)}`);
        continue;
      }
      const csv = await res.text();
      console.log(`[sheet-sync] ${sheetName} → got ${csv.length} chars`);

      const csvLines = splitCSVLines(csv);
      if (csvLines.length < 2) {
        console.warn(`[sheet-sync] ${sheetName} → only ${csvLines.length} lines in CSV`);
        return [];
      }

      const headers = csvLines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
      console.log(`[sheet-sync] ${sheetName} headers: [${headers.join(", ")}]`);

      return csvLines.slice(1).map((line) => {
        const values = parseCSVLine(line);
        const row: SheetRow = {};
        headers.forEach((h, i) => {
          row[h] = values[i] ?? null;
        });
        return row;
      });
    } catch (err) {
      console.error(`[sheet-sync] Fetch error for ${sheetName}:`, err?.message || err);
      if (err?.cause) console.error(`[sheet-sync]   cause:`, err.cause);
    }
  }

  console.error(`[sheet-sync] All URLs failed for ${sheetName}`);
  return [];
}

function splitCSVLines(csv: string): string[] {
  const lines: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (inQuotes) {
      current += ch;
      if (ch === '"') {
        if (csv[i + 1] === '"') {
          current += csv[i + 1];
          i++;
        } else {
          inQuotes = false;
        }
      }
    } else {
      if (ch === '"') {
        current += ch;
        inQuotes = true;
      } else if (ch === "\n") {
        lines.push(current);
        current = "";
      } else if (ch === "\r") {
        continue;
      } else {
        current += ch;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
  }
  result.push(current.trim());
  return result;
}

function mapToTableName(sheetName: string): string {
  const map: Record<string, string> = {
    clients: "clients",
    compliance: "compliance_items",
    notices: "notices",
    documents: "documents",
    misReports: "mis_reports",
    invoices: "invoices",
    regulatoryUpdates: "regulatory_updates",
    firmSettings: "firm_settings",
    firmBilling: "firm_billing",
    gstReconRuns: "gst_recon_runs",
    serviceSubscriptions: "service_subscriptions",
    auditLog: "audit_log",
    billingLedger: "billing_ledger",
    documentChaseLog: "document_chase_log",
    gstReconDetails: "gst_recon_details",
    noticeResponseLog: "notice_response_log",
  };
  return map[sheetName] || sheetName;
}

function toSnakeCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();
}

const NIL_UUID = "00000000-0000-0000-0000-000000000000";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUUID(s: unknown): boolean {
  return typeof s === "string" && UUID_RE.test(s);
}

const COLUMN_OVERRIDES: Record<string, Record<string, string | null>> = {
  clients:             { name: "firm_name", ownerPhone: "phone", nextDeadline: "next_deadline", openNotices: "open_notices", tallyStatus: "tally_status", turnover: "turnover", assignedTo: "assigned_to" },
  compliance_items:    { returnType: "name", client: null, owner: null, notes: null },
  notices:             { type: "department", receivedDate: "notice_date", details: "description", client: null, assignedTo: null },
  documents:           { docType: "name", client: null, lastFollowUp: null, period: null, notes: null },
  mis_reports:         { period: "month", generatedDate: "generated_at", client: null, clientId: null, sentTo: null, opened: null },
  invoices:            { taxAmount: "tax_amount", invoiceNo: "invoice_no", client: null, vendor: null, vendorGstin: null, category: null },
  regulatory_updates:  { date: "published_date", affected: "affected_clients", tag: null, referenceNo: null, "[analysis_report]": null, "[analysis_filename]": null, analysis_report: null, analysis_filename: null },
  firm_settings:       { firmName: "firm_name", firmPAN: "pan", partnerPhone: null, partnerEmail: null, bankName: null, bankAccount: null, bankIFSC: null },
  firm_billing:        { month: "billing_month", status: null, invoice_no: null, plan: null, payment_date: null, payment_mode: null },
  gst_recon_runs:      { client: null, period: null, triggered_by: null },
  service_subscriptions: { service: "service_name", client: null, paymentStatus: null, autoRenew: null },
  audit_log:           { user: null, entity_id: null },
  billing_ledger:      {},
  document_chase_log:  {},
  gst_recon_details:   {},
  notice_response_log: { approved_by: null },
};

const FK_LOOKUP: Record<string, { col: string; parent: string }> = {
  compliance_items:    { col: "client_id", parent: "clients" },
  notices:             { col: "client_id", parent: "clients" },
  documents:           { col: "client_id", parent: "clients" },
  invoices:            { col: "client_id", parent: "clients" },
  service_subscriptions: { col: "client_id", parent: "clients" },
  billing_ledger:      { col: "client_id", parent: "clients" },
  document_chase_log:  { col: "document_id", parent: "documents" },
  notice_response_log: { col: "notice_id", parent: "notices" },
  gst_recon_details:   { col: "run_id", parent: "gst_recon_runs" },
};

const INT_COLUMNS = new Set([
  "amount", "tax_amount", "total", "tax", "credits_used", "credits_total",
  "billed_amount", "rate_per_credit", "matched_count", "mismatched_count",
  "gstr2b_count", "books_count", "itc_at_risk", "duration_sec", "price",
  "taxable_value", "books_amount", "books_tax", "difference", "open_notices",
]);

const DATE_COLUMNS = new Set([
  "date", "due_date", "notice_date", "requested_date", "filed_date",
  "published_date", "start_date", "end_date", "run_date", "sent_date",
  "paid_date", "generated_at", "timestamp", "response_date", "uploaded_at",
  "created_at", "updated_at", "invoice_date", "next_deadline",
]);

const ARRAY_COLUMNS = new Set(["services", "highlights", "affected_clients"]);

const NOT_NULL_FK_DEFAULTS: Record<string, Record<string, string>> = {
  clients: { owner_id: NIL_UUID },
  compliance_items: { client_id: NIL_UUID },
  notices: { client_id: NIL_UUID },
  documents: { client_id: NIL_UUID },
  mis_reports: { owner_id: NIL_UUID },
  invoices: { client_id: NIL_UUID },
  regulatory_updates: { owner_id: NIL_UUID },
  firm_settings: { owner_id: NIL_UUID },
  firm_billing: { owner_id: NIL_UUID },
  gst_recon_runs: { owner_id: NIL_UUID },
  service_subscriptions: { client_id: NIL_UUID },
  audit_log: { owner_id: NIL_UUID },
  billing_ledger: { client_id: NIL_UUID },
  document_chase_log: { document_id: NIL_UUID },
  gst_recon_details: { run_id: NIL_UUID },
  notice_response_log: { notice_id: NIL_UUID },
};

function normalizeDate(v: string): string | null {
  if (!v || !v.trim()) return null;
  let d = v.trim();
  if (d.length === 19 && d[10] === "T") return d;
  const ddmm = d.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (ddmm) return `${ddmm[3]}-${ddmm[2]}-${ddmm[1]}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(d)) return d.substring(0, 10);
  return null;
}

function parseArrayValue(v: string): string | null {
  if (!v || !v.trim()) return null;
  const s = v.trim();
  if (s.includes(";")) {
    const items = s.split(";").map((x) => x.trim()).filter(Boolean);
    return items.length ? `{${items.join(",")}}` : null;
  }
  try {
    const parsed = JSON.parse(s);
    if (Array.isArray(parsed) && parsed.length) {
      const flattened = parsed.flat(Infinity).map(String);
      const items = flattened.filter((i) => !i.startsWith("[") && !i.startsWith("{"));
      if (items.length) return `{${items.join(",")}}`;
    }
  } catch {
    // JSON parse failed
  }
  const words = s.match(/[a-z]{2,}/gi);
  if (words?.length) return `{${[...new Set(words)].join(",")}}`;
  return null;
}

function formatColumnValue(dbCol: string, value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return null;

  const vs = String(value);

  if (DATE_COLUMNS.has(dbCol)) {
    const nd = normalizeDate(vs);
    if (!nd) return null;
    if (dbCol === "timestamp" || dbCol === "generated_at" || dbCol === "uploaded_at" || dbCol === "created_at" || dbCol === "updated_at") {
      return nd.length === 10 ? nd + "T00:00:00Z" : nd;
    }
    return nd;
  }

  if (INT_COLUMNS.has(dbCol)) {
    const n = parseFloat(vs);
    if (isNaN(n)) return null;
    return Math.round(n);
  }

  if (ARRAY_COLUMNS.has(dbCol)) {
    return parseArrayValue(vs);
  }

  return vs;
}

function mapRowToTableRow(row: SheetRow, tableName: string): SheetRow {
  const overrides = COLUMN_OVERRIDES[tableName] || {};
  const fkDefaults = NOT_NULL_FK_DEFAULTS[tableName] || {};
  const mapped: SheetRow = { ...fkDefaults };

  for (const [csvCol, value] of Object.entries(row)) {
    if (value === undefined) continue;
    let dbCol = overrides[csvCol];
    if (dbCol === undefined) dbCol = toSnakeCase(csvCol);
    if (dbCol === null) continue;
    const formatted = formatColumnValue(dbCol, value);
    if (formatted === null && dbCol in fkDefaults) continue;
    mapped[dbCol] = formatted;
  }

  return mapped;
}

async function syncSheet(
  supabase: ReturnType<typeof createClient>,
  sheetName: string,
  gid: string,
  ownerId: string,
  uuidTracking: Record<string, Record<string, string>>,
) {
  const tableName = mapToTableName(sheetName);
  const rows = await fetchSheetData(sheetName, gid);

  if (rows.length === 0) {
    console.log(`[sheet-sync] No data for ${tableName}, skipping`);
    return { table: tableName, synced: 0 };
  }

  const isFirmSettings = tableName === "firm_settings";
  const fkInfo = FK_LOOKUP[tableName];

  const track: Record<string, string> = {};

  const mappedRows = rows
    .map((row) => {
      const mapped = mapRowToTableRow(row, tableName);

      if (mapped.id && !isUUID(mapped.id)) mapped.id = crypto.randomUUID();
      if (!mapped.id) mapped.id = crypto.randomUUID();

      if (fkInfo) {
        const fkVal = mapped[fkInfo.col];
        if (fkVal !== null && fkVal !== undefined && !isUUID(fkVal) && typeof fkVal === "string") {
          if (uuidTracking[fkInfo.parent]) {
            const tracked = uuidTracking[fkInfo.parent][fkVal];
            if (tracked) {
              console.log(`[sheet-sync] ${tableName}: resolved ${fkInfo.col} "${fkVal}" → ${tracked}`);
              mapped[fkInfo.col] = tracked;
            } else {
              console.warn(`[sheet-sync] ${tableName}: skipping row — ${fkInfo.parent} id "${fkVal}" not found`);
              return null;
            }
          } else {
            console.warn(`[sheet-sync] ${tableName}: skipping row — parent ${fkInfo.parent} not seeded yet`);
            return null;
          }
        }
        if (mapped[fkInfo.col] === NIL_UUID) {
          return null;
        }
      }

      if (tableName === "documents" && (mapped.name === null || mapped.name === undefined || String(mapped.name).trim() === "")) {
        return null;
      }

      if (mapped.owner_id === NIL_UUID) {
        mapped.owner_id = ownerId;
      }

      const csvId = String(row.id ?? "");
      if (csvId && !isUUID(csvId) && isUUID(mapped.id)) {
        track[csvId] = String(mapped.id);
      }

      return mapped;
    })
    .filter((r): r is SheetRow => r !== null);

  const seenIds = new Set<string>();
  for (const row of mappedRows) {
    const id = String(row.id);
    if (isUUID(id)) {
      if (seenIds.has(id)) {
        row.id = crypto.randomUUID();
      } else {
        seenIds.add(id);
      }
    }
  }

  const rowsToUpsert = isFirmSettings ? mappedRows.slice(0, 1) : mappedRows;

  if (tableName === "firm_settings") {
    console.log(`[sheet-sync] ${tableName} sample row:`, JSON.stringify(rowsToUpsert[0]));
  }

  const conflictCol = isFirmSettings ? "owner_id" : "id";
  const { error } = await supabase.from(tableName).upsert(rowsToUpsert, { onConflict: conflictCol });

  if (error) {
    console.error(`[sheet-sync] Failed to sync ${tableName}:`, error.message);
    return { table: tableName, synced: 0, error: error.message };
  }

  if (Object.keys(track).length) {
    uuidTracking[tableName] = track;
    console.log(`[sheet-sync] ${tableName}: tracked ${Object.keys(track).length} id mappings`);
  }

  console.log(`[sheet-sync] Synced ${rowsToUpsert.length} rows to ${tableName}`);
  return { table: tableName, synced: rowsToUpsert.length };
}

Deno.serve(async () => {
  try {
    const testRes = await fetch("https://httpbin.org/get");
    console.log(`[sheet-sync] Connectivity test: HTTP ${testRes.status}`);
  } catch (e) {
    console.error(`[sheet-sync] Connectivity test FAILED:`, e?.message || e);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  let ownerId = NIL_UUID;
  try {
    const { data: users, error: userErr } = await supabase.auth.admin.listUsers();
    if (!userErr && users?.users?.length) {
      ownerId = users.users[0].id;
      console.log(`[sheet-sync] Using owner_id: ${ownerId}`);
    } else {
      console.warn(`[sheet-sync] No auth users found, using nil UUID — tables with owner_id FK may fail`);
    }
  } catch (e) {
    console.warn(`[sheet-sync] Could not list users: ${e?.message || e}`);
  }

  const uuidTracking: Record<string, Record<string, string>> = {};
  const results: Array<{ table: string; synced: number; error?: string }> = [];

  const run = async (sheetName: string) =>
    results.push(await syncSheet(supabase, sheetName, SHEET_GIDS[sheetName], ownerId, uuidTracking));

  // Phase 1: tables with no inter-table FK dependencies
  await run("clients");
  await run("firmSettings");
  await run("firmBilling");
  await run("regulatoryUpdates");
  await run("misReports");
  await run("auditLog");

  // Phase 2: tables that depend on clients (client_id FK)
  await run("compliance");
  await run("notices");
  await run("documents");
  await run("invoices");
  await run("serviceSubscriptions");
  await run("billingLedger");

  // Phase 3: tables with minimal deps (nullable client_id, or cascading from phase 2)
  await run("gstReconRuns");
  await run("documentChaseLog");
  await run("noticeResponseLog");
  await run("gstReconDetails");

  const summary = {
    success: true,
    timestamp: new Date().toISOString(),
    tables: results.filter((r) => r.synced > 0).length,
    totalRows: results.reduce((sum, r) => sum + r.synced, 0),
    errors: results.filter((r) => "error" in r),
    details: results,
  };

  return new Response(JSON.stringify(summary), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});