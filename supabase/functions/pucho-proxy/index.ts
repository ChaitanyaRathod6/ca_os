import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// --- webhook registry (action → env var name) ---
const WEBHOOK_MAP: Record<string, string> = {
  quickStatsRefresh: "PUCHO_WF03_URL",
  clientOnboarding: "PUCHO_WF05_URL",
  clientProfileUpdate: "PUCHO_WF06_URL",
  subscriptionRenewal: "PUCHO_WF08_URL",
  gstReconTrigger: "PUCHO_WF16_URL",
  gstMatchBooks: "PUCHO_WF17_URL",
  gstMismatchReport: "PUCHO_WF18_URL",
  documentRequest: "PUCHO_WF20_URL",
  bulkDocumentRequest: "PUCHO_WF23_URL",
  documentReceivedFiling: "PUCHO_WF24_URL",
  documentChase: "PUCHO_WF25_URL",
  noticeDraftResponse: "PUCHO_WF26_URL",
  noticeApprovalDispatch: "PUCHO_WF27_URL",
  noticeSaveDraft: "PUCHO_WF48_URL",
  noticePreviewDraft: "PUCHO_WF49_URL",
  invoiceOcrExtraction: "PUCHO_WF30_URL",
  invoicePushTally: "PUCHO_WF31_URL",
  invoiceGeneration: "PUCHO_WF33_URL",
  bulkInvoiceProcessing: "PUCHO_WF34_URL",
  misEmailDistribution: "PUCHO_WF36_URL",
  customReportBuilder: "PUCHO_WF38_URL",
  regulatoryBroadcast: "PUCHO_WF40_URL",
  regulatoryImpactAnalysis: "PUCHO_WF41_URL",
  firmSettingsSync: "PUCHO_WF42_URL",
  userRoleUpdate: "PUCHO_WF43_URL",
  whatsappRouter: "PUCHO_WF47_URL",
  complianceReminder: "PUCHO_WF50_URL",
  complianceRemindAll: "PUCHO_WF51_URL",
  complianceFile: "PUCHO_WF52_URL",
  clientAssignment: "PUCHO_WF53_URL",
  auditLog: "PUCHO_WF54_URL",
};

// --- in-memory rate limiter (10 req/min/user) ---
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count++;
  return true;
}

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const configuredOrigin = Deno.env.get("FRONTEND_ORIGIN") || "";
  const allowedOrigins = new Set([configuredOrigin, "http://localhost:5173", "http://localhost:5174"].filter(Boolean));
  const isLocalDev = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const allowOrigin = allowedOrigins.has(origin) || isLocalDev ? origin : configuredOrigin || "*";

  return {
  "Access-Control-Allow-Origin": allowOrigin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Vary": "Origin",
  };
}

const EMPTY_DRAFT_MESSAGES = new Set([
  "Draft generated successfully. Review and edit before sending.",
]);

function isMeaningfulDraft(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && !EMPTY_DRAFT_MESSAGES.has(value.trim());
}

// --- extract draft_text from Pucho sync webhook response (direct or nested step output) ---
function extractDraftText(data: unknown): string {
  const seen = new Set<unknown>();
  const preferredKeys = ["draft_text", "draftText", "draft", "approved_text", "response", "content", "text"];

  function visit(value: unknown): string {
    if (isMeaningfulDraft(value)) return value.trim();
    if (!value || typeof value !== "object" || seen.has(value)) return "";
    seen.add(value);

    const record = value as Record<string, unknown>;
    for (const key of preferredKeys) {
      const nested = visit(record[key]);
      if (nested) return nested;
    }
    for (const nested of Object.values(record)) {
      const found = visit(nested);
      if (found) return found;
    }
    return "";
  }

  return visit(data);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function firstMeaningful(...values: unknown[]): unknown {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function asNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

// --- dual-write: action → target table + field mapping ---
const DUAL_WRITE_MAP: Record<string, { table: string; fields: (p: Record<string, unknown>, u: { id: string; user_metadata?: Record<string, unknown> }, data?: Record<string, unknown>) => Record<string, unknown> }> = {
  clientOnboarding: {
    table: "clients",
    fields: (p, u) => ({
      id: p.id,
      owner_id: u.user_metadata?.firm_owner_id || u.id,
      firm_name: p.name || p.client_name || p.firm_name,
      pan: p.pan,
      gstin: p.gstin,
      contact_name: p.contact_name || p.name || '',
      email: p.email,
      phone: p.ownerPhone || p.phone,
      address: p.address,
      services: p.services,
      status: p.status || "active",
      turnover_display: p.turnover ? (String(p.turnover).includes("Cr") ? String(p.turnover) : `₹ ${p.turnover} Cr`) : null,
      turnover_cr: p.turnover ? parseFloat(String(p.turnover).replace(/[^0-9.]/g, "")) : null,
    }),
  },
  gstReconTrigger: {
    table: "gst_recon_runs",
    fields: (p, u) => ({
      owner_id: u.user_metadata?.firm_owner_id || u.id,
      client_id: p.client_id,
      run_date: new Date().toISOString(),
      status: "pending",
    }),
  },
  invoiceOcrExtraction: {
    table: "invoices",
    fields: (p, u) => ({
      client_id: p.client_id,
      invoice_no: p.invoice_no || p.invoice_id,
      status: "processing",
      ocr_data: p.ocr_data || null,
    }),
  },
  invoiceGeneration: {
    table: "invoices",
    fields: (p, u, data) => {
      const out = asRecord(data);
      const subtotal = firstMeaningful(out.subtotal, out.billing_amount, p.subtotal);
      const taxAmount = firstMeaningful(out.taxAmount, out.tax_amount, out.billing_tax, p.taxAmount, p.tax_amount);
      const total = firstMeaningful(out.total, out.billing_total, p.total);
      return {
        id: firstMeaningful(out.invoice_id, out.id, p.invoice_id, p.id) || crypto.randomUUID(),
        owner_id: u.user_metadata?.firm_owner_id || u.id,
        client_id: firstMeaningful(out.client_id, p.client_id),
        invoice_no: firstMeaningful(out.invoice_no, out.invoiceNo, out.invoice_number, p.invoice_no),
        date: firstMeaningful(out.date, out.invoiceDate, p.date) || new Date().toISOString().slice(0, 10),
        amount: asNumber(subtotal || total),
        tax_amount: asNumber(taxAmount),
        total: asNumber(total || subtotal),
        status: firstMeaningful(out.status, p.status) || "pending",
        vendor: firstMeaningful(out.vendor, p.vendor),
        vendor_gstin: firstMeaningful(out.vendorGstin, out.vendor_gstin, p.vendorGstin, p.vendor_gstin),
        category: firstMeaningful(out.category, p.category) || "Sales",
      };
    },
  },
  documentRequest: {
    table: "documents",
    fields: (p) => ({
      client_id: p.client_id,
      name: p.doc_type || "Requested Document",
      type: p.doc_type,
      requested_date: p.requested_date || new Date().toISOString().slice(0, 10),
      status: "pending",
    }),
  },
  noticeDraftResponse: {
    table: "notice_response_log",
    fields: (p, _u, data) => ({
      id: crypto.randomUUID(),
      notice_id: p.notice_id,
      draft_text: extractDraftText(data) || (isMeaningfulDraft(p.draft_text) ? p.draft_text : ""),
      approved_by: null,
      dispatched_to: null,
      dispatch_method: "Email",
      response_date: new Date().toISOString(),
    }),
  },
  noticeSaveDraft: {
    table: "notice_response_log",
    fields: (p, _u, data) => ({
      id: crypto.randomUUID(),
      notice_id: p.notice_id,
      draft_text: extractDraftText(data) || (isMeaningfulDraft(p.draft_text) ? p.draft_text : ""),
      approved_by: isMeaningfulDraft(p.approved_by) ? p.approved_by : null,
      dispatched_to: isMeaningfulDraft(p.dispatched_to) ? p.dispatched_to : null,
      dispatch_method: isMeaningfulDraft(p.dispatch_method) ? p.dispatch_method : "Email",
      response_date: isMeaningfulDraft(p.response_date) ? p.response_date : new Date().toISOString(),
    }),
  },
  firmSettingsSync: {
    table: "firm_settings",
    fields: (p, u) => ({
      owner_id: u.id,
      firm_name: p.firm_name,
      pan: p.pan,
      gstin: p.gstin,
      address: p.address,
      logo_url: p.logo_url,
    }),
  },
};
Deno.serve(async (req: Request) => {
  const CORS_HEADERS = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const { action, payload } = body;

    // Validate action
    if (!action || typeof action !== "string" || !WEBHOOK_MAP[action]) {
      if (action === "_health") {
        return new Response(
          JSON.stringify({ success: true, status: "healthy", timestamp: new Date().toISOString() }),
          { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ success: false, error: "Invalid or missing action" }),
        { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // Verify JWT session or fall back to service-role
    const authHeader = req.headers.get("Authorization");
    let userId: string;
    let firmOwnerId: string;

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) {
        return new Response(
          JSON.stringify({ success: false, error: "Unauthorized" }),
          { status: 401, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }
      userId = user.id;
      firmOwnerId = (user.user_metadata?.firm_owner_id as string) || user.id;
    } else {
      userId = payload?._user_id as string || "service";
      firmOwnerId = payload?._firm_id as string || "service";
    }

    // Rate limit
    if (!checkRateLimit(userId)) {
      return new Response(
        JSON.stringify({ success: false, error: "Rate limit exceeded" }),
        { status: 429, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // Get webhook URL from server-side env
    const envVarName = WEBHOOK_MAP[action];
    const webhookUrl = Deno.env.get(envVarName);

    if (!webhookUrl) {
      console.error(`[pucho-proxy] Missing env var: ${envVarName}`);
      return new Response(
        JSON.stringify({ success: false, error: "Workflow not configured" }),
        { status: 503, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // Forward to Pucho webhook
    const puchoPayload = {
      ...payload,
      _proxy_user_id: userId,
      _proxy_firm_id: firmOwnerId,
      _proxy_timestamp: new Date().toISOString(),
    };

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(puchoPayload),
    });

    if (!response.ok) {
      console.error(`[pucho-proxy] Webhook ${action} returned ${response.status}`);
      return new Response(
        JSON.stringify({ success: false, error: "Workflow execution failed" }),
        { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json().catch(() => null);

    // Write to audit_log
    try {
      const { error: auditErr } = await supabase.from("audit_log").insert({
        owner_id: firmOwnerId,
        workflow_id: action,
        action: "webhook_forward",
        entity_type: "workflow",
        entity_id: payload?.run_id || payload?.id || null,
        new_value: JSON.stringify({ action, payload_summary: JSON.stringify(payload).slice(0, 1000) }),
        user: userId,
      });
      if (auditErr) {
        console.error("[pucho-proxy] Audit log write failed:", auditErr.message);
      }
    } catch (auditErr) {
      console.error("[pucho-proxy] Audit log write exception:", auditErr);
    }

    // Dual-write to entity table
    const dualWrite = DUAL_WRITE_MAP[action];
    if (dualWrite && payload) {
      const row = dualWrite.fields(payload as Record<string, unknown>, { id: userId, user_metadata: { firm_owner_id: firmOwnerId } }, data as Record<string, unknown>);
      if ((action === "noticeDraftResponse" || action === "noticeSaveDraft") && !isMeaningfulDraft(row.draft_text)) {
        console.error(`[pucho-proxy] ${action} returned no draft_text; refusing empty notice_response_log write`, data);
        return new Response(
          JSON.stringify({ success: false, error: "Workflow returned no draft_text", data }),
          { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }
      const { data: insertData, error: dwErr } = await supabase.from(dualWrite.table).upsert(row, { onConflict: 'id' }).select();
      if (dwErr) {
        console.error(`[pucho-proxy] Dual-write to ${dualWrite.table} failed:`, dwErr.message);
        return new Response(
          JSON.stringify({ success: false, error: `Database insert failed: ${dwErr.message}` }),
          { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }
      console.log(`[pucho-proxy] Dual-write to ${dualWrite.table} succeeded`);
      if (insertData && insertData.length > 0) {
        return new Response(
          JSON.stringify({ success: true, data: insertData[0] }),
          { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({ success: true, data }),
      { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[pucho-proxy] Error:", err);
    return new Response(
      JSON.stringify({ success: false, error: "Internal server error" }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }
});
