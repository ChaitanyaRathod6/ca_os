const PROXY_URL = import.meta.env.VITE_PUCHO_PROXY_URL;

export async function triggerWorkflow(action, payload = {}) {
  if (!PROXY_URL || PROXY_URL.includes("placeholder") || PROXY_URL.includes("<project>")) {
    console.warn("[api] Proxy URL not configured. Returning mock response.");
    await new Promise((r) => setTimeout(r, 800));
    return { success: true, message: "Action completed (mock mode)." };
  }

  const token = await getSessionToken();

  console.group(`[api] ${action} (proxy)`);
  console.log("Proxy URL:", PROXY_URL);
  console.log("Payload:", JSON.stringify({ action, payload }, null, 2));

  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(PROXY_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ action, payload }),
  });

  const responseText = await response.text();
  console.log("Status:", response.status, response.statusText);
  console.log("Response:", responseText);
  console.groupEnd();

  if (!response.ok) {
    let parsed;
    try { parsed = JSON.parse(responseText); } catch { parsed = { error: `HTTP ${response.status}` }; }
    throw new Error(parsed.error || "Workflow failed");
  }

  try { return JSON.parse(responseText); } catch { return { success: true, raw: responseText }; }
}

async function getSessionToken() {
  const mod = await import("./supabase.js");
  const supabase = mod.default;
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

export async function triggerGstRecon({ runId, clientId, clientName, gstin, period, twobFileUrl, caPhone }) {
  return triggerWorkflow("gstReconTrigger", {
    run_id: runId,
    client_id: clientId,
    client_name: clientName,
    gstin,
    period,
    twob_file_url: twobFileUrl,
    ca_phone: caPhone,
  });
}

export async function triggerMatchBooks(runId) {
  return triggerWorkflow("gstMatchBooks", { run_id: runId });
}

export async function triggerDocRequest({ id, client, clientId, docType, period, notes }) {
  return triggerWorkflow("documentRequest", {
    id,
    client,
    client_id: clientId || "",
    doc_type: docType,
    period: period || "Current Month",
    notes: notes || "",
    requestedDate: new Date().toISOString(),
  });
}

export async function triggerNoticeDraft(noticeId, authorityName) {
  return triggerWorkflow("noticeDraftResponse", { notice_id: noticeId, authority_name: authorityName || '' });
}

export async function triggerNoticeDispatch(payload) {
  return triggerWorkflow("noticeApprovalDispatch", payload);
}

export async function triggerSaveDraft({ notice_id, draft_text, response_date, approved_by, dispatched_to, dispatch_method }) {
  return triggerWorkflow("noticeSaveDraft", { notice_id, draft_text, response_date, approved_by: approved_by || '', dispatched_to: dispatched_to || '', dispatch_method: dispatch_method || 'Email' });
}

export async function triggerPreviewDraft(noticeId) {
  return triggerWorkflow("noticePreviewDraft", { notice_id: noticeId });
}

export async function triggerInvoiceOcr(invoiceId, fileUrl) {
  return triggerWorkflow("invoiceOcrExtraction", { invoice_id: invoiceId, file_url: fileUrl });
}

export async function triggerInvoiceTally(invoiceId) {
  return triggerWorkflow("invoicePushTally", { invoice_id: invoiceId });
}

export async function triggerMismatchReport(runId) {
  return triggerWorkflow("gstMismatchReport", { run_id: runId });
}

export async function triggerMisDistribution(payload) {
  return triggerWorkflow("misEmailDistribution", payload);
}

export async function triggerRegulatoryBroadcast(updateId, clientIds) {
  return triggerWorkflow("regulatoryBroadcast", { update_id: updateId, client_ids: clientIds });
}

export async function triggerFirmSettingsSync(payload) {
  return triggerWorkflow("firmSettingsSync", payload);
}

export async function triggerUserRoleUpdate(payload) {
  return triggerWorkflow("userRoleUpdate", payload);
}

export async function triggerWhatsappMessage(payload) {
  return triggerWorkflow("whatsappRouter", payload);
}

export async function triggerClientOnboarding(payload) {
  return triggerWorkflow("clientOnboarding", payload);
}

export async function triggerQuickStatsRefresh() {
  return triggerWorkflow("quickStatsRefresh", {});
}

export async function triggerInvoiceGeneration(payload) {
  return triggerWorkflow("invoiceGeneration", payload);
}

export async function triggerCustomReport(payload) {
  return triggerWorkflow("customReportBuilder", payload);
}

export async function triggerClientProfileUpdate(payload) {
  return triggerWorkflow("clientProfileUpdate", payload);
}

export async function triggerSubscriptionRenewal(payload) {
  return triggerWorkflow("subscriptionRenewal", payload);
}

export async function triggerBulkDocumentRequest(payload) {
  return triggerWorkflow("bulkDocumentRequest", payload);
}

export async function triggerDocumentReceivedFiling(payload) {
  return triggerWorkflow("documentReceivedFiling", payload);
}

export async function triggerDocumentChase(payload) {
  return triggerWorkflow("documentChase", payload);
}

export async function triggerBulkInvoiceProcessing(payload) {
  return triggerWorkflow("bulkInvoiceProcessing", payload);
}

export async function triggerRegulatoryImpactAnalysis(payload) {
  return triggerWorkflow("regulatoryImpactAnalysis", payload);
}

const PUBLISHED_ANALYSIS_CSV =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vTtVaSSZdpW_ti6Mz9jNqxM8DJK8RaaxjejxxMOU68ZQOzDlgbile5cub_mn2uK65cmwn8Vya2pd2MS/pub?gid=672189500&single=true&output=csv";

function splitCSVRows(text) {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      current += ch;
      if (ch === '"' && i + 1 < normalized.length && normalized[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
        current += ch;
      } else if (ch === '\n') {
        rows.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  if (current) rows.push(current);
  return rows;
}

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else current += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") { result.push(current.trim()); current = ""; }
      else current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export async function fetchAnalysisReport(updateId, maxRetries = 15) {
  for (let i = 0; i < maxRetries; i++) {
    await new Promise(r => setTimeout(r, 2000));
    try {
      const res = await fetch(`${PUBLISHED_ANALYSIS_CSV}&_cb=${Date.now()}`);
      if (!res.ok) { console.warn(`[fetchAnalysisReport] attempt ${i + 1}: HTTP ${res.status}`); continue; }
      const csv = await res.text();
      const lines = splitCSVRows(csv.trim());
      if (lines.length < 2) { console.warn(`[fetchAnalysisReport] attempt ${i + 1}: empty CSV`); continue; }
      const headers = parseCSVLine(lines[0]).map(h => h.replace(/^"|"$/g, ""));
      const idIdx = headers.indexOf("id");
      const reportIdx = headers.indexOf("analysis_report");
      const filenameIdx = headers.indexOf("analysis_filename");
      if (idIdx === -1) break;
      for (let j = 1; j < lines.length; j++) {
        const vals = parseCSVLine(lines[j]).map(v => v.replace(/^"|"$/g, ""));
        if (vals[idIdx] === updateId) {
          const report = reportIdx >= 0 ? (vals[reportIdx] || "") : "";
          if (!report) { console.warn(`[fetchAnalysisReport] attempt ${i + 1}: report not yet written`); continue; }
          const filename = filenameIdx >= 0 ? (vals[filenameIdx] || "") : "";
          return { success: true, found: true, report, filename };
        }
      }
      console.warn(`[fetchAnalysisReport] attempt ${i + 1}: update_id ${updateId} not found yet`);
    } catch (e) {
      console.warn(`[fetchAnalysisReport] attempt ${i + 1} failed:`, e);
    }
  }
  return { success: false, found: false, report: "", filename: "" };
}

export async function triggerComplianceReminder({ id, client, returnType, dueDate }) {
  return triggerWorkflow("complianceReminder", { compliance_id: id, client_name: client, return_type: returnType, due_date: dueDate });
}

export async function triggerComplianceRemindAll({ items }) {
  return triggerWorkflow("complianceRemindAll", { items });
}

export async function triggerComplianceFile({ id, client, returnType, filedDate }) {
  return triggerWorkflow("complianceFile", { compliance_id: id, client_name: client, return_type: returnType, filed_date: filedDate });
}

export async function triggerClientAssignment({ clientId, clientName, assignedTo }) {
  return triggerWorkflow("clientAssignment", { client_id: clientId, client_name: clientName, assigned_to: assignedTo || "" });
}

export async function triggerAuditLog({ action, entity_type, entity_id, new_value, user }) {
  return triggerWorkflow("auditLog", { action, entity_type, entity_id, new_value, user });
}

export default triggerWorkflow;