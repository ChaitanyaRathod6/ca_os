import { createClient as _createSupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export { supabaseUrl };

let supabase = null;

export function getSupabaseClient() {
  if (!supabase && supabaseUrl && supabaseAnonKey) {
    supabase = _createSupabaseClient(supabaseUrl, supabaseAnonKey);
  }
  return supabase;
}

export default getSupabaseClient();

async function _query(table, q) {
  const client = getSupabaseClient();
  if (!client) {
    console.warn(`[Supabase] Client not initialized — ${table} returning null`);
    return { data: null, error: new Error("Supabase not configured") };
  }
  return q(client.from(table));
}

export function generateRunId() {
  return crypto.randomUUID();
}

// ============================================================
// Clients
// ============================================================
export async function getClients() {
  const { data, error } = await _query("clients", (q) => q.select("*").order("created_at", { ascending: false }));
  return { data, error };
}

export async function getClient(id) {
  const { data, error } = await _query("clients", (q) => q.select("*").eq("id", id).single());
  return { data, error };
}

export async function createClient(clientData) {
  const { data, error } = await _query("clients", (q) => q.insert(clientData).select().single());
  return { data, error };
}

export async function updateClient(id, updates) {
  const { data, error } = await _query("clients", (q) => q.update(updates).eq("id", id).select().single());
  return { data, error };
}

export async function deleteClient(id) {
  const { error } = await _query("clients", (q) => q.delete().eq("id", id));
  return { error };
}

// ============================================================
// Compliance Items
// ============================================================
export async function getComplianceItems(clientId) {
  const q = (qb) => {
    let query = qb.select("*").order("due_date", { ascending: true });
    if (clientId) query = query.eq("client_id", clientId);
    return query;
  };
  const { data, error } = await _query("compliance_items", q);
  return { data, error };
}

export async function createComplianceItem(item) {
  const { data, error } = await _query("compliance_items", (q) => q.insert(item).select().single());
  return { data, error };
}

export async function updateComplianceItem(id, updates) {
  const { data, error } = await _query("compliance_items", (q) => q.update(updates).eq("id", id).select().single());
  return { data, error };
}

export async function deleteComplianceItem(id) {
  const { error } = await _query("compliance_items", (q) => q.delete().eq("id", id));
  return { error };
}

// ============================================================
// Notices
// ============================================================
export async function getNotices(clientId) {
  const q = (qb) => {
    let query = qb.select("*").order("due_date", { ascending: true });
    if (clientId) query = query.eq("client_id", clientId);
    return query;
  };
  const { data, error } = await _query("notices", q);
  return { data, error };
}

export async function createNotice(notice) {
  const { data, error } = await _query("notices", (q) => q.insert(notice).select().single());
  return { data, error };
}

export async function updateNotice(id, updates) {
  const { data, error } = await _query("notices", (q) => q.update(updates).eq("id", id).select().single());
  return { data, error };
}

export async function deleteNotice(id) {
  const { error } = await _query("notices", (q) => q.delete().eq("id", id));
  return { error };
}

// ============================================================
// Documents
// ============================================================
export async function getDocuments(clientId) {
  const q = (qb) => {
    let query = qb.select("*").order("created_at", { ascending: false });
    if (clientId) query = query.eq("client_id", clientId);
    return query;
  };
  const { data, error } = await _query("documents", q);
  return { data, error };
}

export async function createDocument(doc) {
  const { data, error } = await _query("documents", (q) => q.insert(doc).select().single());
  return { data, error };
}

export async function updateDocument(id, updates) {
  const { data, error } = await _query("documents", (q) => q.update(updates).eq("id", id).select().single());
  return { data, error };
}

export async function deleteDocument(id) {
  const { error } = await _query("documents", (q) => q.delete().eq("id", id));
  return { error };
}

// ============================================================
// MIS Reports
// ============================================================
export async function getMisReports() {
  const { data, error } = await _query("mis_reports", (q) => q.select("*").order("generated_at", { ascending: false }));
  return { data, error };
}

export async function createMisReport(report) {
  const { data, error } = await _query("mis_reports", (q) => q.insert(report).select().single());
  return { data, error };
}

// ============================================================
// Invoices
// ============================================================
export async function getInvoices(clientId) {
  const q = (qb) => {
    let query = qb.select("*").order("created_at", { ascending: false });
    if (clientId) query = query.eq("client_id", clientId);
    return query;
  };
  const { data, error } = await _query("invoices", q);
  return { data, error };
}

export async function createInvoice(invoice) {
  const { data, error } = await _query("invoices", (q) => q.insert(invoice).select().single());
  return { data, error };
}

export async function updateInvoice(id, updates) {
  const { data, error } = await _query("invoices", (q) => q.update(updates).eq("id", id).select().single());
  return { data, error };
}

export async function deleteInvoice(id) {
  const { error } = await _query("invoices", (q) => q.delete().eq("id", id));
  return { error };
}

// ============================================================
// Regulatory Updates
// ============================================================
export async function getRegulatoryUpdates() {
  const { data, error } = await _query("regulatory_updates", (q) =>
    q.select("*").order("published_date", { ascending: false })
  );
  return { data, error };
}

// ============================================================
// Firm Settings
// ============================================================
export async function getFirmSettings() {
  const { data, error } = await _query("firm_settings", (q) => q.select("*").limit(1).single());
  return { data, error };
}

export async function updateFirmSettings(updates) {
  const { data: existing } = await getFirmSettings();
  if (!existing) {
    const { data, error } = await _query("firm_settings", (q) => q.insert(updates).select().single());
    return { data, error };
  }
  const { data, error } = await _query("firm_settings", (q) =>
    q.update(updates).eq("id", existing.id).select().single()
  );
  return { data, error };
}

// ============================================================
// Firm Billing
// ============================================================
export async function getFirmBilling() {
  const { data, error } = await _query("firm_billing", (q) =>
    q.select("*").order("created_at", { ascending: false }).limit(12)
  );
  return { data, error };
}

// ============================================================
// GST Recon Runs
// ============================================================
export async function getGstReconRuns(clientId) {
  const q = (qb) => {
    let query = qb.select("*").order("run_date", { ascending: false });
    if (clientId) query = query.eq("client_id", clientId);
    return query;
  };
  const { data, error } = await _query("gst_recon_runs", q);
  return { data, error };
}

export async function createReconRun(run) {
  const { data, error } = await _query("gst_recon_runs", (q) => q.insert(run).select().single());
  return { data, error };
}

export async function updateReconRun(id, updates) {
  const { data, error } = await _query("gst_recon_runs", (q) => q.update(updates).eq("id", id).select().single());
  return { data, error };
}

// ============================================================
// Service Subscriptions
// ============================================================
export async function getSubscriptions(clientId) {
  const q = (qb) => {
    let query = qb.select("*");
    if (clientId) query = query.eq("client_id", clientId);
    return query;
  };
  const { data, error } = await _query("service_subscriptions", q);
  return { data, error };
}

export async function createSubscription(sub) {
  const { data, error } = await _query("service_subscriptions", (q) => q.insert(sub).select().single());
  return { data, error };
}

export async function updateSubscription(id, updates) {
  const { data, error } = await _query("service_subscriptions", (q) =>
    q.update(updates).eq("id", id).select().single()
  );
  return { data, error };
}

// ============================================================
// Audit Log
// ============================================================
export async function getAuditLogs(limit = 100) {
  const { data, error } = await _query("audit_log", (q) =>
    q.select("*").order("timestamp", { ascending: false }).limit(limit)
  );
  return { data, error };
}

// ============================================================
// Billing Ledger
// ============================================================
export async function getBillingLedger(clientId) {
  const q = (qb) => {
    let query = qb.select("*").order("created_at", { ascending: false });
    if (clientId) query = query.eq("client_id", clientId);
    return query;
  };
  const { data, error } = await _query("billing_ledger", q);
  return { data, error };
}

export async function createBillingEntry(entry) {
  const { data, error } = await _query("billing_ledger", (q) => q.insert(entry).select().single());
  return { data, error };
}

export async function updateBillingEntry(id, updates) {
  const { data, error } = await _query("billing_ledger", (q) => q.update(updates).eq("id", id).select().single());
  return { data, error };
}

// ============================================================
// Document Chase Log
// ============================================================
export async function getChaseLogs(documentId) {
  const q = (qb) => {
    let query = qb.select("*").order("timestamp", { ascending: false });
    if (documentId) query = query.eq("document_id", documentId);
    return query;
  };
  const { data, error } = await _query("document_chase_log", q);
  return { data, error };
}

export async function createChaseLog(entry) {
  const { data, error } = await _query("document_chase_log", (q) => q.insert(entry).select().single());
  return { data, error };
}

// ============================================================
// GST Recon Details
// ============================================================
export async function getReconDetails(runId) {
  const { data, error } = await _query("gst_recon_details", (q) =>
    q.select("*").eq("run_id", runId).order("vendor_name")
  );
  return { data, error };
}

export async function createReconDetail(detail) {
  const { data, error } = await _query("gst_recon_details", (q) => q.insert(detail).select().single());
  return { data, error };
}

// ============================================================
// Notice Response Log
// ============================================================
export async function getResponseLogs(noticeId) {
  const q = (qb) => {
    let query = qb.select("*").order("response_date", { ascending: false });
    if (noticeId) query = query.eq("notice_id", noticeId);
    return query;
  };
  const { data, error } = await _query("notice_response_log", q);
  return { data, error };
}

export async function createResponseLog(entry) {
  const { data, error } = await _query("notice_response_log", (q) => q.insert(entry).select().single());
  return { data, error };
}

// ============================================================
// Storage Uploads
// ============================================================
export async function uploadFile(bucket, path, file) {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error("Supabase not configured");
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${path}/${safeName}`;

  const { error } = await client.storage.from(bucket).upload(filePath, file, {
    upsert: true,
    contentType: file.type,
  });

  if (error) throw new Error(`Upload failed: ${error.message}`);

  const { data } = await client.storage.from(bucket).createSignedUrl(filePath, 3600);
  return { filePath, signedUrl: data?.signedUrl };
}

export async function getSignedUrl(bucket, filePath) {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data } = await client.storage.from(bucket).createSignedUrl(filePath, 3600);
  return data?.signedUrl;
}