import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const ALLOWED_TYPES = ["csv", "pdf"] as const;
const ALLOWED_TABLES = [
  "clients", "compliance_items", "notices", "documents",
  "invoices", "billing_ledger", "gst_recon_runs", "gst_recon_details",
  "mis_reports", "service_subscriptions", "audit_log",
] as const;

type ExportType = (typeof ALLOWED_TYPES)[number];
type ExportTable = (typeof ALLOWED_TABLES)[number];

const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRate(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 60) return false;
  entry.count++;
  return true;
}

function rowsToCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const lines = rows.map((row) =>
    headers.map((h) => {
      const val = row[h];
      if (val === null || val === undefined) return "";
      const str = typeof val === "object" ? JSON.stringify(val) : String(val);
      return str.includes(",") || str.includes('"') || str.includes("\n")
        ? `"${str.replace(/"/g, '""')}"`
        : str;
    }).join(",")
  );
  return [headers.join(","), ...lines].join("\n");
}

function htmlTable(rows: Record<string, unknown>[], tableName: string): string {
  if (rows.length === 0) return `<p>No data in ${tableName}</p>`;
  const headers = Object.keys(rows[0]);
  const headerRow = headers.map((h) => `<th>${h}</th>`).join("");
  const bodyRows = rows
    .map(
      (row) =>
        `<tr>${headers.map((h) => `<td>${row[h] ?? ""}</td>`).join("")}</tr>`
    )
    .join("");
  return `<table border="1" cellpadding="4" style="border-collapse:collapse;width:100%"><thead><tr>${headerRow}</tr></thead><tbody>${bodyRows}</tbody></table>`;
}

const ALLOWED_ORIGIN = Deno.env.get("FRONTEND_ORIGIN") || "*";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
    });
  }

  const ip = req.headers.get("x-forwarded-for") || "unknown";
  if (!checkRate(ip)) {
    return new Response(
      JSON.stringify({ success: false, error: "Rate limit exceeded" }),
      { status: 429, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
    );
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(
      JSON.stringify({ success: false, error: "Missing authorization" }),
      { status: 401, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
    );
  }

  const token = authHeader.replace("Bearer ", "");
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) {
    return new Response(
      JSON.stringify({ success: false, error: "Unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
    );
  }

  try {
    const body = await req.json();
    const { type, table, filters } = body as {
      type: ExportType;
      table: ExportTable;
      filters?: Record<string, unknown>;
    };

    if (!type || !ALLOWED_TYPES.includes(type)) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid type. Use 'csv' or 'pdf'" }),
        { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
      );
    }

    if (!table || !ALLOWED_TABLES.includes(table)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Invalid table. Allowed: ${ALLOWED_TABLES.join(", ")}`,
        }),
        { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
      );
    }

    let query = supabase.from(table).select("*");

    if (filters) {
      for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== null && value !== "") {
          query = query.eq(key, value);
        }
      }
    }

    const { data, error } = await query;

    if (error) {
      return new Response(
        JSON.stringify({ success: false, error: error.message }),
        { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
      );
    }

    const rows = data as Record<string, unknown>[];
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const fileName = `${table}_${timestamp}`;

    if (type === "csv") {
      const csvContent = rowsToCsv(rows);
      const filePath = `${user.id}/${fileName}.csv`;

      const { error: uploadErr } = await supabase.storage
        .from("reports")
        .upload(filePath, new Blob([csvContent], { type: "text/csv" }), {
          contentType: "text/csv",
          upsert: true,
        });

      if (uploadErr) {
        return new Response(
          JSON.stringify({ success: false, error: uploadErr.message }),
          { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
        );
      }

      const { data: signed } = await supabase.storage
        .from("reports")
        .createSignedUrl(filePath, 3600);

      return new Response(
        JSON.stringify({
          success: true,
          type: "csv",
          rowCount: rows.length,
          fileUrl: signed?.signedUrl,
        }),
        { status: 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
      );
    }

    if (type === "pdf") {
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${table} Report</title><style>body{font-family:Arial,sans-serif;padding:20px}h1{font-size:18px;margin-bottom:12px}table{font-size:12px}th{background:#8b5cf6;color:#fff;padding:6px 8px;text-align:left}td{padding:4px 8px}tr:nth-child(even){background:#f5f3ff}</style></head><body><h1>${table} Report — ${new Date().toLocaleDateString("en-IN")}</h1>${htmlTable(rows, table)}</body></html>`;
      const filePath = `${user.id}/${fileName}.html`;

      const { error: uploadErr } = await supabase.storage
        .from("reports")
        .upload(filePath, new Blob([html], { type: "text/html" }), {
          contentType: "text/html",
          upsert: true,
        });

      if (uploadErr) {
        return new Response(
          JSON.stringify({ success: false, error: uploadErr.message }),
          { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
        );
      }

      const { data: signed } = await supabase.storage
        .from("reports")
        .createSignedUrl(filePath, 3600);

      return new Response(
        JSON.stringify({
          success: true,
          type: "pdf",
          rowCount: rows.length,
          fileUrl: signed?.signedUrl,
        }),
        { status: 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: "Unsupported type" }),
      { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
    );
  } catch (err) {
    console.error("[export-report] Error:", err);
    return new Response(
      JSON.stringify({ success: false, error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
    );
  }
});