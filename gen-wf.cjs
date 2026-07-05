const fs = require('fs');
const path = require('path');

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

function sheetsTrigger(displayName, sheetId) {
  return {
    name: 'trigger', type: 'PIECE_TRIGGER', displayName, valid: true,
    settings: { pieceName: '@puchoaistudio/tool-google-sheets', pieceVersion: '^2.0.0', triggerName: 'new-or-updated-row', input: { auth: '', spreadsheetId: SS, sheetId } }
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
  // If propertySettings is empty but input has keys beyond 'auth', build propertySettings
  if (Object.keys(settings.propertySettings).length === 0) {
    const keys = Object.keys(input).filter(k => k !== 'auth');
    if (keys.length > 0) {
      const ps = {};
      for (const k of keys) {
        if (k === 'values') {
          ps[k] = { type: 'MANUAL', schema: {} };
        } else {
          ps[k] = { type: 'MANUAL' };
        }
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

function loopAction(name, displayName, items, firstLoopAction, nextAction = null) {
  return {
    name, type: 'LOOP', displayName, valid: true, skip: false,
    settings: { items },
    firstLoopAction,
    nextAction
  };
}

function routerAction(name, displayName, branches, children) {
  return {
    name, type: 'ROUTER', displayName, valid: true, skip: false,
    settings: { branches, executionType: 'EXECUTE_FIRST_MATCH' },
    children, nextAction: null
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

function sheetsFind(name, displayName, sheetId, columnName, searchValue, limit = 1) {
  return pieceAction(name, displayName, '@puchoaistudio/tool-google-sheets', 'find_rows', {
    spreadsheetId: SS, sheetId, columnName, searchValue, limit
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

function llmAction(name, displayName, query, model = 'gpt-4o') {
  return pieceAction(name, displayName, '@puchoaistudio/tool-llm-ai', 'askLlm', {
    model, query, temperature: 0.7, maxTokens: '500'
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

function dateAction(name, displayName, fmt = 'YYYY-MM-DD') {
  return pieceAction(name, displayName, '@puchoaistudio/tool-date-helper', 'get_current_date', {
    timeFormat: fmt, timeZone: 'Asia/Kolkata'
  }, { retry: true, continue: false, propertySettings: { timeFormat: { type: 'MANUAL' }, timeZone: { type: 'MANUAL' } } });
}

function auditLog(name, displayName, workflowId, action, entityType, entityId, oldValue, newValue, user = 'system') {
  const vals = {
    timestamp: '{{$now}}', workflow_id: workflowId, action,
    entity_type: entityType, entity_id: entityId, old_value: oldValue, new_value: newValue, user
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
// WF-07: Service Expiry Alert
// =============================================
(function() {
  const code3 = [
    'export const code = async (inputs) => {',
    '  const subs = inputs.subscriptions || [];',
    '  const clients = inputs.clients || [];',
    '  const clientMap = {};',
    '  for (const c of clients) clientMap[c.id || c.clientId] = c;',
    '  const today = new Date();',
    '  const expiring = [];',
    '  for (const sub of subs) {',
    "    if (sub.status === 'cancelled' || sub.status === 'expired') continue;",
    '    const endDate = new Date(sub.end_date || sub.endDate);',
    '    if (isNaN(endDate.getTime())) continue;',
    '    const diffDays = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));',
    '    if (diffDays <= 30 && diffDays >= 0) {',
    '      const cl = clientMap[sub.client_id || sub.clientId] || {};',
    '      expiring.push({',
    '        subscription_id: sub.id || sub.subscription_id || "",',
    '        client_name: cl.name || cl.clientName || "Client",',
    '        client_phone: cl.phone || cl.ownerPhone || "",',
    '        service: sub.service_name || sub.serviceName || "",',
    '        end_date: sub.end_date || sub.endDate || "",',
    '        days_left: diffDays',
    '      });',
    '    }',
    '  }',
    '  return { expiring, count: expiring.length };',
    '};'
  ].join('\n');

  const wf = baseTemplate('WF-07 Service Expiry Alert',
    'Runs every day at 8 AM IST. Reads serviceSubscriptions to find subscriptions expiring within 30 days. For each, looks up client phone from clients sheet and sends WhatsApp renewal reminder. Updates the last notification date on the subscription.',
    ['service', 'expiry', 'alert', 'renewal', 'schedule'],
    'WF-07 Service Expiry Alert');

  const trigger = scheduleTrigger('Every Day at 8 AM IST', {
    triggerName: 'every_day',
    input: { hour_of_the_day: 8, timezone: 'Asia/Kolkata', run_on_weekends: false }
  });

  const s1 = sheetsGetAll('step_1', 'Read Service Subscriptions', '1913334534', 500);
  const s2 = sheetsGetAll('step_2', 'Read Clients', '501268765', 1000);
  const s3 = codeAction('step_3', 'Find Expiring Subscriptions', code3, {
    subscriptions: '{{step_1[\'data\']}}',
    clients: '{{step_2[\'data\']}}'
  });

  const loopBody = chain(
    waAction('step_4a', 'Send WhatsApp Renewal Reminder',
      '{{step_4[loopItem][\'client_phone\']}}',
      'Hi {{step_4[loopItem][\'client_name\']}},\nYour *{{step_4[loopItem][\'service\']}}* subscription expires in *{{step_4[loopItem][\'days_left\']}}* days. Please renew to avoid service disruption.\n\n\u2014 CA Practice OS'),
    sheetsUpdate('step_4b', 'Update Last Notification Date', '1913334534', 'id',
      '{{step_4[loopItem][\'subscription_id\']}}',
      { last_notification: '{{$now}}' })
  );

  const loop = loopAction('step_4', 'Loop Through Expiring Subscriptions',
    '{{step_3[\'expiring\']}}', loopBody);

  trigger.nextAction = chain(s1, s2, s3, loop);
  wf.template.trigger = trigger;

  fs.writeFileSync('pucho-workflows/p2-nice-to-have/wf-07-service-expiry-alert.json', JSON.stringify(wf, null, 2));
  console.log('WF-07 done');
})();

// =============================================
// WF-08: Subscription Renewal
// =============================================
(function() {
  const wf = baseTemplate('WF-08 Subscription Renewal',
    'Receives subscription_id and renewal_period via webhook. Reads serviceSubscriptions to find the row. Updates the subscription end_date. Updates firmBilling with the renewal charge. Sends WhatsApp confirmation to client. Returns success.',
    ['subscription', 'renewal', 'billing', 'webhook'],
    'WF-08 Subscription Renewal');

  const trigger = webhookTrigger('When Subscription Renewal Submitted via Webhook');

  const code1 = [
    'export const code = async (inputs) => {',
    '  const rows = inputs.subRow || [];',
    '  if (rows.length === 0) return { found: false, error: "subscription_not_found" };',
    '  const sub = rows[0];',
    '  const period = inputs.body.renewal_period || 12;',
    '  const oldEnd = new Date(sub.end_date || sub.endDate || new Date());',
    '  const newEnd = new Date(oldEnd.getTime() + period * 30 * 24 * 60 * 60 * 1000);',
    '  const charge = parseFloat(sub.custom_rate || sub.customRate || sub.monthly_rate || 0) * period;',
    '  return {',
    '    found: true,',
    '    subscription_id: inputs.body.subscription_id || "",',
    '    client_id: sub.client_id || sub.clientId || "",',
    '    client_name: sub.client_name || sub.clientName || "Client",',
    '    client_phone: sub.client_phone || sub.clientPhone || "",',
    '    service: sub.service_name || sub.serviceName || "",',
    '    old_end_date: sub.end_date || sub.endDate || "",',
    '    new_end_date: newEnd.toISOString().slice(0, 10),',
    '    renewal_period: period,',
    '    charge: charge',
    '  };',
    '};'
  ].join('\n');

  const s1 = sheetsFind('step_1', 'Find Subscription by ID', '1913334534', 'id',
    '{{trigger[\'body\'][\'subscription_id\']}}', 1);
  const s2 = codeAction('step_2', 'Compute Renewal Details', code1, {
    subRow: '{{step_1[\'data\']}}',
    body: '{{trigger[\'body\']}}'
  });
  const s3 = sheetsUpdate('step_3', 'Update Subscription End Date', '1913334534', 'id',
    '{{trigger[\'body\'][\'subscription_id\']}}',
    { end_date: '{{step_2[\'new_end_date\']}}', status: 'active' });
  const s4 = sheetsInsert('step_4', 'Add Billing Charge', '110651398', {
    client_id: '{{step_2[\'client_id\']}}',
    client_name: '{{step_2[\'client_name\']}}',
    service: '{{step_2[\'service\']}}',
    amount: '{{step_2[\'charge\']}}',
    billing_date: '{{$now}}',
    type: 'renewal',
    status: 'pending'
  });
  const s5 = waNotify('step_5', 'Send WhatsApp Confirmation to Client',
    '{{step_2[\'client_phone\']}}',
    'Your *{{step_2[\'service\']}}* subscription has been renewed for {{step_2[\'renewal_period\']}} months. Valid until *{{step_2[\'new_end_date\']}}*.\\n\\nAmount: \\u20B9{{step_2[\'charge\']}}\\n\\u2014 CA Practice OS');
  const s6 = returnResponse('step_6', 'Return Success Response', {
    success: true,
    subscription_id: '{{trigger[\'body\'][\'subscription_id\']}}',
    new_end_date: '{{step_2[\'new_end_date\']}}',
    charge: '{{step_2[\'charge\']}}',
    message: 'Subscription renewed successfully'
  });

  trigger.nextAction = chain(s1, s2, s3, s4, s5, s6);
  wf.template.trigger = trigger;

  fs.writeFileSync('pucho-workflows/p2-nice-to-have/wf-08-subscription-renewal.json', JSON.stringify(wf, null, 2));
  console.log('WF-08 done');
})();

// =============================================
// WF-09: Client Portal Status
// =============================================
(function() {
  const code1 = [
    'export const code = async (inputs) => {',
    '  const clients = inputs.clients || [];',
    '  const today = new Date();',
    '  const inactive30d = [];',
    '  const inactive60d = [];',
    '  for (const c of clients) {',
    '    if (!c.last_active) { inactive30d.push(c); continue; }',
    '    const lastActive = new Date(c.last_active);',
    '    if (isNaN(lastActive.getTime())) continue;',
    '    const daysInactive = Math.ceil((today - lastActive) / (1000 * 60 * 60 * 24));',
    '    if (daysInactive >= 60) inactive60d.push({ ...c, daysInactive });',
    '    else if (daysInactive >= 30) inactive30d.push({ ...c, daysInactive });',
    '  }',
    '  let msg = "\\uD83D\\uDCBB *CLIENT PORTAL STATUS*\\n";',
    '  msg += "Active: " + (clients.length - inactive30d.length - inactive60d.length) + "/" + clients.length + "\\n";',
    '  if (inactive30d.length > 0) msg += "Inactive 30d+: " + inactive30d.length + "\\n";',
    '  if (inactive60d.length > 0) {',
    '    msg += "\\n\\u{1F534} Inactive 60d+ (" + inactive60d.length + "):\\n";',
    '    for (const c of inactive60d.slice(0, 5)) msg += "  \\u2022 " + (c.name || c.clientName) + " - " + c.daysInactive + "d\\n";',
    '  }',
    '  msg += "\\n\\u2014 CA Practice OS";',
    '  return { inactive30d: inactive30d.length, inactive60d: inactive60d.length, total: clients.length, active: clients.length - inactive30d.length - inactive60d.length, message: msg, partnerPhone: "{{PP}}" };',
    '};'
  ].join('\n').replace('{{PP}}', PP);

  const wf = baseTemplate('WF-09 Client Portal Status',
    'Runs every day at 7 AM IST. Reads clients to check each client\'s last_active date. Flags clients inactive for 30+ days. Sends WhatsApp summary to partner. Stores stats in store.',
    ['client', 'portal', 'status', 'inactivity', 'schedule'],
    'WF-09 Client Portal Status');

  const trigger = scheduleTrigger('Every Day at 7 AM IST', {
    triggerName: 'every_day',
    input: { hour_of_the_day: 7, timezone: 'Asia/Kolkata', run_on_weekends: false }
  });

  const s1 = sheetsGetAll('step_1', 'Read All Clients', '501268765', 1000);
  const s2 = codeAction('step_2', 'Check Client Activity', code1, {
    clients: '{{step_1[\'data\']}}'
  });
  const s3 = waNotify('step_3', 'Send WhatsApp Status Summary',
    '{{step_2[\'partnerPhone\']}}',
    '{{step_2[\'message\']}}');
  const s4 = pieceAction('step_4', 'Store Portal Stats', '@puchoaistudio/tool-store', 'put', {
    key: 'client_portal_status',
    value: 'Active:{{step_2[\'active\']}},Inactive30d:{{step_2[\'inactive30d\']}},Inactive60d:{{step_2[\'inactive60d\']}}'
  }, { retry: false, continue: true,
    propertySettings: { key: { type: 'MANUAL' }, value: { type: 'MANUAL' } }
  });

  trigger.nextAction = chain(s1, s2, s3, s4);
  wf.template.trigger = trigger;

  fs.writeFileSync('pucho-workflows/p2-nice-to-have/wf-09-client-portal-status.json', JSON.stringify(wf, null, 2));
  console.log('WF-09 done');
})();

// =============================================
// WF-15: Compliance Status Notify
// =============================================
(function() {
  const code1 = [
    "export const code = async (inputs) => {",
    "  const rows = inputs.clientRows || [];",
    "  if (rows.length === 0) return { hasClient: false, clientName: '', clientPhone: '' };",
    "  const c = rows[0];",
    "  return { hasClient: true, clientName: c.name || c.clientName || 'Client', clientPhone: c.phone || c.ownerPhone || '' };",
    "};"
  ].join('\n');

  const wf = baseTemplate('WF-15 Compliance Status Notify',
    'Triggered by new-or-updated-row on complianceItems sheet. When status changes, reads the associated client from clients sheet and sends WhatsApp notification about the status change. Logs to auditLog.',
    ['compliance', 'status', 'notify', 'client'],
    'WF-15 Compliance Status Notify');

  const trigger = sheetsTrigger('When Compliance Item Status Changes', '397389916');

  const s1 = sheetsFind('step_1', 'Find Related Client', '501268765', 'name',
    '{{trigger[\'row\'][\'client\']}}', 1);
  const s2 = codeAction('step_2', 'Extract Client Contact', code1, {
    clientRows: '{{step_1[\'data\']}}'
  });
  const s3Text = "Status update for *{{trigger['row']['returnType']}}*: \\u2014 CA Practice OS";
   const s3 = waNotify('step_3', 'Send WhatsApp Status Notification',
    '{{step_2[\'clientPhone\']}}', s3Text);
  const s4 = auditLog('step_4', 'Log Status Change to Audit', 'WF-15', 'compliance_status_notify', 'compliance',
    '{{trigger[\'row\'][\'id\']}}', '', 'Status:{{trigger[\'row\'][\'status\']}}');

  trigger.nextAction = chain(s1, s2, s3, s4);
  wf.template.trigger = trigger;

  fs.writeFileSync('pucho-workflows/p2-nice-to-have/wf-15-compliance-status-notify.json', JSON.stringify(wf, null, 2));
  console.log('WF-15 done');
})();

console.log('All 4 workflows written successfully');
