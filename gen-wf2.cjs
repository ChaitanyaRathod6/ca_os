const fs = require('fs');

const SS = '1_SfnQkdAIuNFMGJTi4I0pHdfA4EwaDIb3XZpZYe-9M0';
const PP = '919876543210';

function baseTemplate(name, desc, tags, displayName) {
  return {
    created: 0, updated: 0, name, description: desc, tags,
    template: { displayName, trigger: null, valid: true, schemaVersion: '7' }
  };
}

function webhookTrigger(displayName) {
  return {
    name: 'trigger', type: 'PIECE_TRIGGER', displayName, valid: true,
    settings: { pieceName: '@puchoaistudio/tool-webhook', pieceVersion: '^2.0.0', triggerName: 'catch_webhook', input: { authType: 'none', authFields: {} } }
  };
}

function scheduleTrigger(displayName, input) {
  return {
    name: 'trigger', type: 'PIECE_TRIGGER', displayName, valid: true,
    settings: { pieceName: '@puchoaistudio/tool-schedule', pieceVersion: '^2.0.0', triggerName: input.triggerName || 'every_day', input: input.input || { hour_of_the_day: 8, timezone: 'Asia/Kolkata' } }
  };
}

function pieceAction(name, displayName, pieceName, actionName, input, opts = {}) {
  const settings = {
    input: { auth: '', ...input },
    pieceName, actionName, pieceVersion: '^2.0.0',
    propertySettings: opts.propertySettings || {},
    sampleData: {},
    errorHandlingOptions: {
      retryOnFailure: { value: opts.retry !== undefined ? opts.retry : false },
      continueOnFailure: { value: opts.continue !== undefined ? opts.continue : false }
    }
  };
  if (Object.keys(settings.propertySettings).length === 0) {
    const keys = Object.keys(input).filter(k => k !== 'auth');
    if (keys.length > 0) {
      const ps = {};
      for (const k of keys) {
        if (k === 'values') { ps[k] = { type: 'MANUAL', schema: {} }; }
        else { ps[k] = { type: 'MANUAL' }; }
      }
      settings.propertySettings = ps;
    }
  }
  return { name, type: 'PIECE', displayName, valid: true, skip: false, settings };
}

function codeAction(name, displayName, codeStr, inputs, opts = {}) {
  const inputObj = {};
  for (const k of Object.keys(inputs)) inputObj[k] = inputs[k];
  return {
    name, type: 'CODE', displayName, valid: true, skip: false,
    settings: {
      input: inputObj,
      sourceCode: { code: codeStr, packageJson: '{}' },
      sampleData: {},
      errorHandlingOptions: {
        retryOnFailure: { value: opts.retry !== undefined ? opts.retry : false },
        continueOnFailure: { value: opts.continue !== undefined ? opts.continue : false }
      }
    }
  };
}

function loopAction(name, displayName, items, firstLoopAction, nextAction) {
  return {
    name, type: 'LOOP', displayName, valid: true, skip: false,
    settings: { items }, firstLoopAction, nextAction: nextAction || null
  };
}

function returnResponse(name, displayName, fields) {
  const input = { responseType: 'json', fields, respond: 'stop' };
  return pieceAction(name, displayName, '@puchoaistudio/tool-webhook', 'return_response', input, {
    retry: false, continue: false,
    propertySettings: { responseType: { type: 'MANUAL' }, fields: { type: 'MANUAL', schema: {} }, respond: { type: 'MANUAL' } }
  });
}

function sheetsGetAll(name, displayName, sheetId, limit = 500) {
  return pieceAction(name, displayName, '@puchoaistudio/tool-google-sheets', 'get_all_rows', {
    spreadsheetId: SS, sheetId, limit
  }, { retry: true, continue: false });
}

function sheetsInsert(name, displayName, sheetId, values) {
  const ps = { spreadsheetId: { type: 'MANUAL' }, sheetId: { type: 'MANUAL' }, values: { type: 'MANUAL', schema: {} } };
  return pieceAction(name, displayName, '@puchoaistudio/tool-google-sheets', 'insert_row', {
    spreadsheetId: SS, sheetId, values
  }, { retry: true, continue: false, propertySettings: ps });
}

function sheetsUpdate(name, displayName, sheetId, columnName, searchValue, values) {
  const ps = { spreadsheetId: { type: 'MANUAL' }, sheetId: { type: 'MANUAL' }, columnName: { type: 'MANUAL' }, searchValue: { type: 'MANUAL' }, values: { type: 'MANUAL', schema: {} } };
  return pieceAction(name, displayName, '@puchoaistudio/tool-google-sheets', 'update_row', {
    spreadsheetId: SS, sheetId, columnName, searchValue, values
  }, { retry: true, continue: false, propertySettings: ps });
}

function llmAction(name, displayName, query, model) {
  return pieceAction(name, displayName, '@puchoaistudio/tool-llm-ai', 'askLlm', {
    model: model || 'gpt-4o', query, temperature: 0.7, maxTokens: '500'
  }, { retry: false, continue: true,
    propertySettings: { model: { type: 'MANUAL' }, query: { type: 'MANUAL' }, temperature: { type: 'MANUAL' }, maxTokens: { type: 'MANUAL' } }
  });
}

function waAction(name, displayName, to, text) {
  return pieceAction(name, displayName, '@puchoaistudio/tool-whatsapp', 'sendMessage', { to, text }, {
    retry: true, continue: true,
    propertySettings: { to: { type: 'MANUAL' }, text: { type: 'MANUAL' } }
  });
}

function waNotify(name, displayName, to, text) {
  return pieceAction(name, displayName, '@puchoaistudio/tool-whatsapp', 'sendMessage', { to, text }, {
    retry: false, continue: true,
    propertySettings: { to: { type: 'MANUAL' }, text: { type: 'MANUAL' } }
  });
}

function driveAction(name, displayName, fileName, fileContent, folder) {
  return pieceAction(name, displayName, '@puchoaistudio/tool-google-drive', 'upload_gdrive_file', {
    folder: folder || 'Backup', file_name: fileName, file_content: fileContent
  }, { retry: true, continue: true,
    propertySettings: { folder: { type: 'MANUAL' }, file_name: { type: 'MANUAL' }, file_content: { type: 'MANUAL' } }
  });
}

function auditLog(name, displayName, workflowId, action, entityType, entityId, oldValue, newValue, user) {
  const vals = {
    timestamp: '{{$now}}', workflow_id: workflowId, action,
    entity_type: entityType, entity_id: entityId, old_value: oldValue, new_value: newValue, user: user || 'system'
  };
  const ps = { spreadsheetId: { type: 'MANUAL' }, sheetId: { type: 'MANUAL' }, values: { type: 'MANUAL', schema: {
    timestamp: { type: 'SHORT_TEXT', required: false, displayName: 'Timestamp', defaultValue: '' },
    workflow_id: { type: 'SHORT_TEXT', required: false, displayName: 'Workflow ID', defaultValue: '' },
    action: { type: 'SHORT_TEXT', required: false, displayName: 'Action', defaultValue: '' },
    entity_type: { type: 'SHORT_TEXT', required: false, displayName: 'Entity Type', defaultValue: '' },
    entity_id: { type: 'SHORT_TEXT', required: false, displayName: 'Entity ID', defaultValue: '' },
    old_value: { type: 'SHORT_TEXT', required: false, displayName: 'Old Value', defaultValue: '' },
    new_value: { type: 'SHORT_TEXT', required: false, displayName: 'New Value', defaultValue: '' },
    user: { type: 'SHORT_TEXT', required: false, displayName: 'User', defaultValue: '' }
  } } };
  return pieceAction(name, displayName, '@puchoaistudio/tool-google-sheets', 'insert_row', { spreadsheetId: SS, sheetId: 'auditLog', values: vals }, { retry: false, continue: true, propertySettings: ps });
}

function chain(...nodes) {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].nextAction = nodes[i + 1];
  if (nodes.length > 0) nodes[nodes.length - 1].nextAction = null;
  return nodes[0];
}

// =============================================
// WF-23: Bulk Document Request
// =============================================
(function() {
  const code1 = [
    'export const code = async (inputs) => {',
    '  const clients = inputs.clients || [];',
    '  const filter = (inputs.body.client_type || "").toLowerCase();',
    '  const filtered = [];',
    '  for (const c of clients) {',
    "    if (c.status === 'inactive') continue;",
    '    const ct = (c.type || c.clientType || "").toLowerCase();',
    '    if (filter === "all" || filter === "" || ct === filter) {',
    '      filtered.push({',
    '        id: c.id || c.clientId || "",',
    '        name: c.name || c.clientName || "Client",',
    '        phone: c.phone || c.ownerPhone || ""',
    '      });',
    '    }',
    '  }',
    '  return { filtered, count: filtered.length };',
    '};'
  ].join('\n');

  const loopBody = chain(
    sheetsInsert('step_3a', 'Insert Document Request', '1432980608', {
      id: 'DOC-' + Date.now() + '-{{step_3[loopItem][\u0027id\u0027]}}',
      client: '{{step_3[loopItem][\u0027name\u0027]}}',
      docType: '{{trigger[\u0027body\u0027][\u0027docType\u0027]}}',
      status: 'Requested',
      requestedDate: '{{$now}}',
      lastFollowUp: '{{$now}}',
      period: '{{trigger[\u0027body\u0027][\u0027period\u0027]}}'
    }),
    llmAction('step_3b', 'LLM Draft WhatsApp Message',
      'You are a CA firm assistant. Draft a 3-line WhatsApp message requesting the following document from the client. Use the client\'s first name. Friendly, professional tone.\n\nClient: {{step_3[loopItem][\"name\"]}}\nDocument: {{trigger[\"body\"][\"docType\"]}}\nPeriod: {{trigger[\"body\"][\"period\"]}}\n\nWrite ONLY the message. No markdown.'
    ),
    waAction('step_3c', 'Send WhatsApp to Client',
      '{{step_3[loopItem][\"phone\"]}}',
      '{{step_3b[\"data\"][\"response\"]}}')
  );

  const loop = loopAction('step_3', 'Loop Through Filtered Clients',
    '{{step_2[\"filtered\"]}}', loopBody);

  const wf = baseTemplate('WF-23 Bulk Document Request',
    'Receives client_type filter, docType, and period via webhook. Reads clients filtered by type. Loops through matching clients: inserts document request into documents sheet, LLM drafts WhatsApp, sends WhatsApp. Returns summary.',
    ['document', 'bulk', 'request', 'webhook'],
    'WF-23 Bulk Document Request');

  const trigger = webhookTrigger('When Bulk Document Request Submitted via Webhook');

  const s1 = sheetsGetAll('step_1', 'Read All Clients', '501268765', 1000);
  const code2input = { clients: '{{step_1[\"data\"]}}', body: '{{trigger[\"body\"]}}' };
  const s2 = codeAction('step_2', 'Filter Clients by Type', code1, code2input);
  const s4 = returnResponse('step_4', 'Return Summary', {
    success: true,
    clients_processed: '{{step_2[\"count\"]}}',
    docType: '{{trigger[\"body\"][\"docType\"]}}',
    period: '{{trigger[\"body\"][\"period\"]}}',
    message: 'Document requests sent to {{step_2[\"count\"]}} client(s)'
  });

  trigger.nextAction = chain(s1, s2, loop, s4);
  wf.template.trigger = trigger;

  fs.writeFileSync('pucho-workflows/p2-nice-to-have/wf-23-bulk-document-request.json', JSON.stringify(wf, null, 2));
  console.log('WF-23 done');
})();

// =============================================
// WF-24: Document Received Filing
// =============================================
(function() {
  const wf = baseTemplate('WF-24 Document Received Filing',
    'Receives document_id via webhook. Reads documents sheet, updates status to received. LLM drafts thank-you WhatsApp. Sends to client. Logs to documentChaseLog. Saves received document to Google Drive if URL provided. Returns success.',
    ['document', 'received', 'filing', 'webhook'],
    'WF-24 Document Received Filing');

  const trigger = webhookTrigger('When Document Received via Webhook');

  const s1 = sheetsGetAll('step_1', 'Read Documents Sheet', '1432980608', 500);
  const code1 = [
    'export const code = async (inputs) => {',
    '  const docs = inputs.documents || [];',
    '  const docId = (inputs.body.document_id || "").toString();',
    '  const doc = docs.find(d => (d.id || "").toString() === docId);',
    '  if (!doc) return { found: false, document_id: docId };',
    '  return {',
    '    found: true,',
    '    document_id: docId,',
    '    client_name: doc.client || doc.clientName || "Client",',
    '    client_phone: doc.clientPhone || doc.phone || "",',
    '    doc_type: doc.docType || "documents",',
    '    doc_url: inputs.body.document_url || ""',
    '  };',
    '};'
  ].join('\n');
  const s2 = codeAction('step_2', 'Find Document & Extract Info', code1, {
    documents: '{{step_1[\"data\"]}}',
    body: '{{trigger[\"body\"]}}'
  });
  const s3 = sheetsUpdate('step_3', 'Update Document Status to Received', '1432980608', 'id',
    '{{step_2[\"document_id\"]}}',
    { status: 'received', received_date: '{{$now}}' });
  const s4 = llmAction('step_4', 'LLM Draft Thank-You Message',
    "You are a CA firm assistant. Draft a 2-3 line WhatsApp thank-you message confirming receipt of documents from a client. Use the client's first name. Warm, professional tone.\n\nClient: {{step_2[\"client_name\"]}}\nDocument: {{step_2[\"doc_type\"]}}\n\nWrite ONLY the message. No markdown."
  );
  const s5 = waAction('step_5', 'Send WhatsApp Thank-You',
    '{{step_2[\"client_phone\"]}}',
    '{{step_4[\"data\"][\"response\"]}}');
  const s6 = auditLog('step_6', 'Log to Document Chase Log', 'WF-24', 'document_received',
    'document', '{{step_2[\"document_id\"]}}', '', 'status:received');
  const s7 = driveAction('step_7', 'Save Document to Google Drive',
    '{{step_2[\"document_id\"]}}_{{$now}}.pdf',
    '{{trigger[\"body\"][\"document_url\"]}}',
    'Documents');
  const s8 = returnResponse('step_8', 'Return Success', {
    success: true,
    document_id: '{{step_2[\"document_id\"]}}',
    message: 'Document received and processed'
  });

  trigger.nextAction = chain(s1, s2, s3, s4, s5, s6, s7, s8);
  wf.template.trigger = trigger;

  fs.writeFileSync('pucho-workflows/p2-nice-to-have/wf-24-document-received-filing.json', JSON.stringify(wf, null, 2));
  console.log('WF-24 done');
})();

// =============================================
// WF-41: Regulatory Impact Analysis
// =============================================
(function() {
  const code1 = [
    'export const code = async (inputs) => {',
    '  const rows = inputs.regUpdate || [];',
    '  if (rows.length === 0) return { found: false };',
    '  const u = rows[0];',
    '  return {',
    '    found: true,',
    '    update_id: inputs.body.update_id || "",',
    '    title: u.title || "",',
    '    summary: u.summary || "",',
    '    type: u.type || "",',
    '    source: u.source || "",',
    '    content: u.content || u.summary || "",',
    '    affected_client_types: u.affected_client_types || "All"',
    '  };',
    '};'
  ].join('\n');

  const code2 = [
    'export const code = async (inputs) => {',
    '  const llmResponse = inputs.llmAnalysis || "";',
    '  const update = inputs.updateInfo || {};',
    '  const report = [',
    '    "# Regulatory Impact Analysis Report",',
    '    "**Update:** " + (update.title || "N/A"),',
    '    "**Source:** " + (update.source || "N/A"),',
    '    "**Type:** " + (update.type || "N/A"),',
    '    "**Date:** " + new Date().toISOString().slice(0, 10),',
    '    "",',
    '    "## AI Analysis",',
    '    llmResponse,',
    '    "",',
    '    "---",',
    '    "Generated by Pucho AI Studio - CA Practice OS"',
    '  ].join("\\n");',
    '  const filename = "impact_report_" + (update.update_id || "unknown") + "_" + new Date().toISOString().slice(0, 10) + ".txt";',
    '  return { report, filename, update_id: update.update_id || "" };',
    '};'
  ].join('\n');

  const wf = baseTemplate('WF-41 Regulatory Impact Analysis',
    'Receives update_id via webhook. Reads regulatoryUpdates sheet for content. LLM analyzes which client types affected, which return types impacted, and compliance actions needed. Generates impact report and saves to Google Drive. Returns the report.',
    ['regulatory', 'impact', 'analysis', 'llm', 'drive'],
    'WF-41 Regulatory Impact Analysis');

  const trigger = webhookTrigger('When Impact Analysis Requested via Webhook');

  const s1 = sheetsGetAll('step_1', 'Read Regulatory Update', '672189500', 1);
  const s2 = codeAction('step_2', 'Extract Update Info', code1, {
    regUpdate: '{{step_1["data"]}}',
    body: '{{trigger["body"]}}'
  });
  const s3 = llmAction('step_3', 'LLM Analyze Regulatory Impact',
    'You are a CA firm compliance analyst. Analyze this regulatory update and provide a structured impact assessment in 500 words:\n\n1. **Affected Client Types** - Which types of clients are affected (SME, corporate, individual, etc)?\n2. **Return Types Impacted** - Which return/compliance filings are affected (GSTR, ITR, TDS, Audit, etc)?\n3. **Compliance Actions Needed** - What specific actions should the CA firm take?\n4. **Risk Level** - Low/Medium/High/Critical\n5. **Timeline** - When does this take effect?\n\nUpdate:\nTitle: {{step_2["title"]}}\nType: {{step_2["type"]}}\nSource: {{step_2["source"]}}\nSummary: {{step_2["summary"]}}'
  );
  const s4 = codeAction('step_4', 'Generate Impact Report', code2, {
    llmAnalysis: '{{step_3["data"]["response"]}}',
    updateInfo: '{{step_2}}'
  });
  const s5 = driveAction('step_5', 'Save Report to Google Drive',
    '{{step_4["filename"]}}',
    '{{step_4["report"]}}',
    'Regulatory Reports');
  const s6 = returnResponse('step_6', 'Return Impact Report', {
    success: true,
    update_id: '{{step_2["update_id"]}}',
    report: '{{step_4["report"]}}',
    filename: '{{step_4["filename"]}}',
    message: 'Regulatory impact analysis complete'
  });

  trigger.nextAction = chain(s1, s2, s3, s4, s5, s6);
  wf.template.trigger = trigger;

  fs.writeFileSync('pucho-workflows/p2-nice-to-have/wf-41-regulatory-impact-analysis.json', JSON.stringify(wf, null, 2));
  console.log('WF-41 done');
})();

// =============================================
// WF-48: Client Health Score
// =============================================
(function() {
  const codeComp = [
    'export const code = async (inputs) => {',
    '  const ci = inputs.complianceItems || [];',
    '  const invoices = inputs.invoices || [];',
    '  const notices = inputs.notices || [];',
    '  const docs = inputs.documents || [];',
    '  const clientId = (inputs.client.id || inputs.client.clientId || "").toString();',
    '  const filingTotal = ci.filter(r => (r.client_id || "").toString() === clientId).length;',
    '  const filingDone = ci.filter(r => (r.client_id || "").toString() === clientId && (r.status === "filed" || r.status === "Filed")).length;',
    '  const filingRate = filingTotal > 0 ? (filingDone / filingTotal) * 100 : 100;',
    '  const invTotal = invoices.filter(r => (r.client_id || "").toString() === clientId).length;',
    '  const invPaid = invoices.filter(r => (r.client_id || "").toString() === clientId && (r.status === "paid" || r.status === "Paid")).length;',
    '  const paymentRate = invTotal > 0 ? (invPaid / invTotal) * 100 : 100;',
    '  const noticeTotal = notices.filter(r => (r.client_id || "").toString() === clientId).length;',
    '  const noticeResolved = notices.filter(r => (r.client_id || "").toString() === clientId && (r.status === "responded" || r.status === "resolved")).length;',
    '  const noticeScore = noticeTotal > 0 ? (noticeResolved / noticeTotal) * 100 : 100;',
    '  const docTotal = docs.filter(r => (r.client_id || r.client || "").toString() === clientId).length;',
    '  const docDone = docs.filter(r => { const rid = (r.client_id || r.client || "").toString(); return rid === clientId && (r.status === "completed" || r.status === "received"); }).length;',
    '  const docScore = docTotal > 0 ? (docDone / docTotal) * 100 : 100;',
    '  const health = Math.round(filingRate * 0.3 + paymentRate * 0.25 + noticeScore * 0.2 + docScore * 0.15 + (100 - noticeTotal * 2));',
    '  const score = Math.max(0, Math.min(100, health));',
    '  return { client_id: clientId, client_name: inputs.client.name || inputs.client.clientName || "Unknown", filing_rate: filingRate.toFixed(0), payment_rate: paymentRate.toFixed(0), notice_score: noticeScore.toFixed(0), doc_score: docScore.toFixed(0), health_score: score };',
    '};'
  ].join('\n');

  const codeSummary = [
    'export const code = async (inputs) => {',
    '  const results = inputs.loopResults || [];',
    '  const below50 = results.filter(r => r.health_score < 50);',
    '  let msg = "\\u{1F3E5} *MONTHLY CLIENT HEALTH SCORES*\\n\\n";',
    '  const emojis = [];',
    '  for (const r of results.slice(0, 10)) {',
    '    const e = r.health_score >= 80 ? "\\u{1F7E2}" : r.health_score >= 60 ? "\\u{1F7E1}" : r.health_score >= 40 ? "\\u{1F7E0}" : "\\u{1F534}";',
    '    msg += e + " " + r.client_name + ": " + r.health_score + "/100\\n";',
    '  }',
    '  if (results.length > 10) msg += "... and " + (results.length - 10) + " more\\n";',
    '  if (below50.length > 0) {',
    '    msg += "\\n\\u{26A0}\\uFE0F *CRITICAL - Below 50* (" + below50.length + "):\\n";',
    '    for (const r of below50) msg += "\\u{1F534} " + r.client_name + ": " + r.health_score + "\\n";',
    '  }',
    '  msg += "\\n\\u2014 CA Practice OS";',
    '  return { results, below50, belowCount: below50.length, message: msg, partnerPhone: "' + PP + '" };',
    '};'
  ].join('\n');

  const wf = baseTemplate('WF-48 Client Health Score',
    'Runs on the 1st of every month at 9 AM IST. For each active client: reads complianceItems for filing rate, invoices for payment timeliness, notices for notice count, documents for responsiveness. Code computes weighted health score (0-100). Updates clients sheet with health_score. Sends WhatsApp to partner for clients below 50. HUMAN APPROVAL GATE: Review health scores before acting on them.',
    ['client', 'health', 'score', 'monthly', 'schedule'],
    'WF-48 Client Health Score');

  const trigger = scheduleTrigger('1st of Every Month at 9 AM IST', {
    triggerName: 'every_month',
    input: { day_of_the_month: 1, hour_of_the_day: 9, timezone: 'Asia/Kolkata' }
  });

  const s1 = sheetsGetAll('step_1', 'Read Compliance Items', '397389916', 500);
  const s2 = sheetsGetAll('step_2', 'Read Invoices', '97546527', 500);
  const s3 = sheetsGetAll('step_3', 'Read Notices', '664138993', 500);
  const s4 = sheetsGetAll('step_4', 'Read Documents', '1432980608', 500);
  const s5 = sheetsGetAll('step_5', 'Read Clients', '501268765', 1000);

  const s6 = codeAction('step_6', 'Prepare Client List for Scoring', [
    'export const code = async (inputs) => {',
    '  const clients = inputs.clients || [];',
    '  const active = clients.filter(c => c.status !== "inactive" && c.status !== "closed");',
    '  return { activeClients: active, clientCount: active.length };',
    '};'
  ].join('\n'), {
    clients: '{{step_5["data"]}}'
  });

  const loopBody = chain(
    codeAction('step_7a', 'Compute Health Score', codeComp, {
      complianceItems: '{{step_1["data"]}}',
      invoices: '{{step_2["data"]}}',
      notices: '{{step_3["data"]}}',
      documents: '{{step_4["data"]}}',
      client: '{{step_7[loopItem]}}'
    }),
    sheetsUpdate('step_7b', 'Update Client Health Score', '501268765', 'id',
      '{{step_7a["client_id"]}}',
      { health_score: '{{step_7a["health_score"]}}' })
  );

  const loop = loopAction('step_7', 'Loop Through Active Clients',
    '{{step_6["activeClients"]}}', loopBody);

  const s8 = codeAction('step_8', 'Generate Health Summary', codeSummary, {
    loopResults: '{{step_7}}'
  });
  const s9 = waNotify('step_9', 'Send WhatsApp Health Summary',
    '{{step_8["partnerPhone"]}}',
    '{{step_8["message"]}}');

  trigger.nextAction = chain(s1, s2, s3, s4, s5, s6, loop, s8, s9);
  wf.template.trigger = trigger;

  fs.writeFileSync('pucho-workflows/p2-nice-to-have/wf-48-client-health-score.json', JSON.stringify(wf, null, 2));
  console.log('WF-48 done');
})();

console.log('All 4 workflows written successfully');
