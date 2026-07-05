import { create } from 'zustand';
import { SHEET_GIDS, COLUMN_MAPPINGS } from '../config/sheets';
import { fetchSheetCsv, parseCsv } from '../services/sheets';
import { mockClients, mockComplianceItems, mockNotices, mockDocuments, mockMisReports, mockRegulatoryUpdates, mockFirmBilling, mockCreditActions, mockAuditLog, mockBillingLedger, mockDocumentChaseLog, mockGstReconDetails, mockGstReconRuns, mockNoticeResponseLog, mockStaffPerformance, mockSystemHealth, mockServiceSubscriptions, mockStaff } from '../data/mockData';
import { triggerClientAssignment } from '../utils/api';
import { getSupabaseClient } from '../utils/supabase';

let _realtimeChannels = {};

function toSnakeCase(obj) {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return obj;
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = k.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase());
    out[key] = toSnakeCase(v);
  }
  return out;
}

function toInvoiceDbRow(invoice) {
  const row = toSnakeCase(invoice);
  const allowedColumns = [
    'id',
    'owner_id',
    'client_id',
    'invoice_no',
    'date',
    'amount',
    'tax_amount',
    'total',
    'status',
    'vendor',
    'vendor_gstin',
    'category',
    'ocr_data',
    'tally_ref',
  ];
  return Object.fromEntries(
    allowedColumns
      .filter((key) => row[key] !== undefined)
      .map((key) => [key, row[key]])
  );
}

function _refetchTable(supabase, tableKey, get) {
  const dbTable = SUPABASE_TABLE_MAP[tableKey];
  if (!supabase || !dbTable) return null;
  return supabase.from(dbTable).select('*').then(({ data, error }) => {
    if (error) { console.warn(`[store] Realtime refetch ${tableKey} failed:`, error.message); return null; }
    if (!data || !data.length) return data;
    if (!isSupabaseRow(data[0])) return applyMappings(data, tableKey);
    const clientIdToName = {};
    const clients = get().clients;
    clients.forEach(c => { if (c.id) clientIdToName[c.id] = c.name || ''; });
    return applyMappings(data.map(row => normalizeRow(row, tableKey, clientIdToName)), tableKey);
  });
}

function _setupRealtimeChannel(supabase, table, storeKey, set, get) {
  const channel = supabase
    .channel(`${table}-realtime`)
    .on('postgres_changes', { event: '*', schema: 'public', table }, async () => {
      const rows = await _refetchTable(supabase, storeKey, get);
      if (rows) set({ [storeKey]: applyMappings(rows, storeKey) });
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') console.log(`[store] Realtime: ${table}`);
      if (status === 'CHANNEL_ERROR') console.warn(`[store] Realtime error: ${table}`);
    });
  return channel;
}

const SUPABASE_TABLE_MAP = {
  clients: 'clients',
  complianceItems: 'compliance_items',
  notices: 'notices',
  documents: 'document_requests',
  misReports: 'mis_reports',
  invoices: 'invoices',
  regulatoryUpdates: 'regulatory_updates',
  firmSettings: 'firm_settings',
  firmBilling: 'firm_billing',
  gstReconRuns: 'gst_recon_runs',
  serviceSubscriptions: 'service_subscriptions',
  auditLog: 'audit_log',
  billingLedger: 'billing_ledger',
  documentChaseLog: 'document_chase_log',
  gstReconDetails: 'gst_recon_details',
  noticeResponseLog: 'notice_response_log',
  staff: 'staff',
  staffPerformance: 'staff_performance',
};

function applyMappings(rows, mappingKey) {
  const mappings = COLUMN_MAPPINGS[mappingKey] || {};
  return rows.map((row) => {
    const mapped = { ...row };
    for (const [key, fn] of Object.entries(mappings)) {
      if (key in mapped) {
        mapped[key] = fn(mapped[key]);
      }
    }
    return mapped;
  });
}

const SNAKE_TO_CAMEL_MAP = {
  clients: { firm_name: 'name', phone: 'ownerPhone', contact_name: 'contactName', next_deadline: 'nextDeadline', open_notices: 'openNotices', tally_status: 'tallyStatus', assigned_to: 'assignedTo' },
  complianceItems: { name: 'returnType', due_date: 'dueDate', description: 'details', filed_date: 'filedDate' },
  notices: { department: 'type', due_date: 'dueDate', notice_date: 'receivedDate', description: 'details' },
  documents: { doc_type: 'docType', requested_date: 'requestedDate', last_follow_up: 'lastFollowUp', received_date: 'receivedDate' },
  invoices: { tax_amount: 'taxAmount', invoice_no: 'invoiceNo' },
  gstReconRuns: {},
  firmBilling: {},
  regulatoryUpdates: { published_date: 'date', affected_clients: 'affected' },
  misReports: { month: 'period', generated_at: 'generatedDate' },
  serviceSubscriptions: { service_name: 'service', start_date: 'startDate', end_date: 'endDate' },
  billingLedger: { invoice_no: 'invoiceNo', sent_date: 'sentDate', paid_date: 'paidDate' },
  documentChaseLog: {},
  gstReconDetails: {},
  noticeResponseLog: { notice_id: 'noticeId', response_date: 'responseDate', draft_text: 'draftText', approved_by: 'approvedBy', dispatched_to: 'dispatchedTo', dispatch_method: 'dispatchMethod' },
  auditLog: {},
  firmSettings: { firm_name: 'firmName', authority_name: 'authorityName', logo_url: 'logoUrl', default_currency: 'defaultCurrency' },
  staff: {},
  staffPerformance: { filed_count: 'filedCount', pending_count: 'pendingCount', overdue_count: 'overdueCount', notices_responded: 'noticesResponded' },
  systemHealth: {},
};

const PAGE_DEFAULTS = {
  clients: {},
  complianceItems: { owner: '', notes: '' },
  documents: { lastFollowUp: '', period: '', notes: '' },
};

const FK_NAME_RESOLVE = {
  complianceItems: { fkCol: 'client_id', targetCol: 'client' },
  notices: { fkCol: 'client_id', targetCol: 'client' },
  documents: { fkCol: 'client_id', targetCol: 'client' },
  invoices: { fkCol: 'client_id', targetCol: 'client' },
  serviceSubscriptions: { fkCol: 'client_id', targetCol: 'client' },
  billingLedger: { fkCol: 'client_id', targetCol: 'client' },
  gstReconRuns: { fkCol: 'client_id', targetCol: 'client' },
};

function isSupabaseRow(row) {
  if (!row) return false;
  return ('firm_name' in row) || ('client_id' in row) || ('due_date' in row) || ('notice_date' in row) || ('requested_date' in row) || ('doc_type' in row);
}

function normalizeRow(row, tableKey, clientIdToName) {
  const renames = SNAKE_TO_CAMEL_MAP[tableKey] || {};
  const defaults = PAGE_DEFAULTS[tableKey] || {};
  const fkInfo = FK_NAME_RESOLVE[tableKey];
  const out = { ...row, ...defaults };
  for (const [snake, camel] of Object.entries(renames)) {
    if (snake in out) out[camel] = out[snake];
  }
  if (fkInfo && out[fkInfo.fkCol] && clientIdToName) {
    out[fkInfo.targetCol] = clientIdToName[out[fkInfo.fkCol]] || out[fkInfo.fkCol] || '';
  }
  if (tableKey === 'gstReconRuns' && out.run_date) {
    out.period = out.run_date;
    out.month = out.run_date;
  }
  if (tableKey === 'firmBilling' && out.billing_month) {
    out.period = out.billing_month;
  }
  if (tableKey === 'auditLog') {
    if (out.new_value && typeof out.new_value === 'object') {
      out.entity_name = out.entity_name || out.new_value.entity_name || '';
      out.user = out.user || out.new_value.user || '';
    }
  }
  return out;
}

const useAppStore = create((set, get) => ({
  clients: [],
  complianceItems: [],
  notices: [],
  documents: [],
  misReports: [],
  invoices: [],
  regulatoryUpdates: [],
  firmSettings: [],
  firmBilling: [],
  creditActions: [],
  gstReconRuns: [],
  serviceSubscriptions: [],
  dataSources: {},
  loading: false,

  auditLog: [],
  billingLedger: [],
  documentChaseLog: [],
  gstReconDetails: [],
  noticeResponseLog: [],
  staffPerformance: [],
  staff: [],
  systemHealth: [],
  error: null,
  lastFetched: null,
  sheetErrors: {},
  realtimeActive: false,

  initRealtime: () => {
    if (get().realtimeActive) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const tables = [
      { table: 'compliance_items', key: 'complianceItems' },
      { table: 'documents',         key: 'documents' },
      { table: 'notices',           key: 'notices' },
      { table: 'invoices',          key: 'invoices' },
      { table: 'clients',           key: 'clients' },
      { table: 'audit_log',         key: 'auditLog' },
    ];

    for (const { table, key } of tables) {
      _realtimeChannels[table] = _setupRealtimeChannel(supabase, table, key, set, get);
    }

    set({ realtimeActive: true });
  },

  unsubscribeRealtime: () => {
    const supabase = getSupabaseClient();
    Object.values(_realtimeChannels).forEach((ch) => {
      if (supabase) supabase.removeChannel(ch);
    });
    _realtimeChannels = {};
    set({ realtimeActive: false });
  },

  fetchAll: async () => {
    set({ loading: true, error: null, sheetErrors: {} });
    const sheetErrors = {};
    let anySuccess = false;
    const supabase = getSupabaseClient();

    const sheets = [
      { key: 'clients',              gid: SHEET_GIDS.clients,              mapping: 'clients' },
      { key: 'complianceItems',      gid: SHEET_GIDS.complianceItems,      mapping: 'complianceItems' },
      { key: 'notices',              gid: SHEET_GIDS.notices,              mapping: 'notices' },
      { key: 'documents',            gid: SHEET_GIDS.documents,            mapping: 'documents' },
      { key: 'misReports',           gid: SHEET_GIDS.misReports,           mapping: 'misReports' },
      { key: 'invoices',             gid: SHEET_GIDS.invoices,             mapping: 'invoices' },
      { key: 'regulatoryUpdates',    gid: SHEET_GIDS.regulatoryUpdates,    mapping: 'regulatoryUpdates' },
      { key: 'firmSettings',         gid: SHEET_GIDS.firmSettings,         mapping: 'firmSettings' },
      { key: 'firmBilling',          gid: SHEET_GIDS.firmBilling,          mapping: 'firmBilling' },
      { key: 'gstReconRuns',         gid: SHEET_GIDS.gstReconRuns,         mapping: 'gstReconRuns' },
      { key: 'serviceSubscriptions', gid: SHEET_GIDS.serviceSubscriptions, mapping: 'serviceSubscriptions' },
      { key: 'auditLog',            gid: SHEET_GIDS.auditLog,            mapping: 'auditLog' },
      { key: 'billingLedger',       gid: SHEET_GIDS.billingLedger,       mapping: 'billingLedger' },
      { key: 'documentChaseLog',    gid: SHEET_GIDS.documentChaseLog,    mapping: 'documentChaseLog' },
      { key: 'gstReconDetails',     gid: SHEET_GIDS.gstReconDetails,     mapping: 'gstReconDetails' },
      { key: 'noticeResponseLog',   gid: SHEET_GIDS.noticeResponseLog,   mapping: 'noticeResponseLog' },
      { key: 'staffPerformance',    gid: SHEET_GIDS.staffPerformance,    mapping: 'staffPerformance' },
      { key: 'staff',              gid: SHEET_GIDS.staff,              mapping: 'staff' },
      { key: 'systemHealth',        gid: SHEET_GIDS.systemHealth,        mapping: 'systemHealth' },
    ];

    const results = await Promise.allSettled(
      sheets.map(async ({ key, gid, mapping }) => {
        if (supabase && SUPABASE_TABLE_MAP[key]) {
          try {
            const { data, error } = await supabase.from(SUPABASE_TABLE_MAP[key]).select('*');
            if (!error && data && data.length > 0) {
              if (key === 'clients') {
                console.log(`[store] Supabase fetch: ${key} → ${data.length} rows`);
              }
              return { key, rows: data, source: 'supabase' };
            }
            if (error) console.warn(`[store] Supabase fetch failed for "${key}":`, error.message);
          } catch (e) {
            console.warn(`[store] Supabase fetch failed for "${key}", trying Sheets:`, e.message);
          }
        }

        const csv = await fetchSheetCsv(gid);
        if (csv === null) throw new Error(`Failed to fetch sheet: ${key}`);
        const rows = parseCsv(csv);
        return { key, rows: applyMappings(rows, mapping), source: 'sheets' };
      })
    );

    const updates = {};
    const sources = {};
    results.forEach((r, idx) => {
      const { key } = sheets[idx];
      if (r.status === 'fulfilled') {
        updates[key] = r.value.rows;
        sources[key] = r.value.source || 'sheets';
        anySuccess = true;
      } else {
        sheetErrors[key] = r.reason?.message || 'Unknown error';
        console.warn(`[store] Sheet "${key}" failed:`, sheetErrors[key]);
      }
    });

    updates.sheetErrors = sheetErrors;

    const clientIdToName = {};
    const clientsDataSource = updates.clients || [];
    clientsDataSource.forEach(c => {
      if (c.id) clientIdToName[c.id] = c.firm_name || '';
    });

    for (const [key, rows] of Object.entries(updates)) {
      if (Array.isArray(rows) && rows.length > 0 && isSupabaseRow(rows[0])) {
        updates[key] = applyMappings(rows.map(row => normalizeRow(row, key, clientIdToName)), key);
      }
    }

    const staticFallbacks = {
      clients: mockClients,
      complianceItems: mockComplianceItems,
      notices: mockNotices,
      documents: mockDocuments,
      misReports: mockMisReports,
      regulatoryUpdates: mockRegulatoryUpdates,
      firmBilling: mockFirmBilling,
      creditActions: mockCreditActions,
      serviceSubscriptions: mockServiceSubscriptions,
      auditLog: mockAuditLog,
      billingLedger: mockBillingLedger,
      documentChaseLog: mockDocumentChaseLog,
      gstReconDetails: mockGstReconDetails,
      gstReconRuns: mockGstReconRuns,
      noticeResponseLog: mockNoticeResponseLog,
      staffPerformance: mockStaffPerformance,
      staff: mockStaff,
      systemHealth: mockSystemHealth,
    };

    for (const [key, fallback] of Object.entries(staticFallbacks)) {
      const hasSupabase = sources[key] === 'supabase';
      if (!(key in updates)) {
        updates[key] = fallback;
        sources[key] = 'mock';
      } else if (!Array.isArray(updates[key])) {
        updates[key] = fallback;
        sources[key] = 'mock';
      } else if (updates[key].length === 0 && !hasSupabase) {
        updates[key] = fallback;
        sources[key] = 'mock';
      }
    }

    updates.dataSources = sources;

    if (updates.auditLog) {
      const sheetIds = new Set(updates.auditLog.map(e => e.id));
      const freshRuntime = get().auditLog.filter(e => !sheetIds.has(e.id));
      updates.auditLog = [...freshRuntime, ...updates.auditLog];
    }

    if (!anySuccess) {
      updates.error = 'Could not connect to Google Sheets. Using static data.';
    }

    updates.loading = false;
    updates.lastFetched = new Date().toISOString();
    set(updates);

    const finalClients = get().clients;
    console.log(`[store] fetchAll complete: clients=${finalClients.length} rows`);

    get().initRealtime();
  },

  refresh: async () => {
    await get().fetchAll();
  },

  addInvoice: (invoice) => {
    set((state) => ({
      invoices: state.invoices.some((item) => item.id === invoice.id)
        ? state.invoices.map((item) => item.id === invoice.id ? { ...item, ...invoice } : item)
        : [invoice, ...state.invoices],
    }));
    const supabase = getSupabaseClient();
    if (supabase) supabase.from('invoices').upsert(toInvoiceDbRow(invoice), { onConflict: 'id' }).then(({ error }) => {
      if (error) console.warn('[store] addInvoice Supabase write failed:', error.message);
    });
  },

  addGstReconRun: (run) => {
    set((state) => ({ gstReconRuns: [run, ...state.gstReconRuns] }));
    const supabase = getSupabaseClient();
    if (supabase) supabase.from('gst_recon_runs').insert(toSnakeCase(run)).then(({ error }) => {
      if (error) console.warn('[store] addGstReconRun Supabase write failed:', error.message);
    });
  },

  addGstReconDetails: (details) => {
    set((state) => ({ gstReconDetails: [...details, ...state.gstReconDetails] }));
    const supabase = getSupabaseClient();
    if (supabase) supabase.from('gst_recon_details').insert(details.map(toSnakeCase)).then(({ error }) => {
      if (error) console.warn('[store] addGstReconDetails Supabase write failed:', error.message);
    });
  },

  addNoticeResponseLog: (entry) => {
    set((state) => ({ noticeResponseLog: [entry, ...state.noticeResponseLog] }));
    const supabase = getSupabaseClient();
    if (supabase) supabase.from('notice_response_log').insert(toSnakeCase(entry)).then(({ error }) => {
      if (error) console.warn('[store] addNoticeResponseLog Supabase write failed:', error.message);
    });
  },

  addAuditLog: (entry) => {
    set((state) => ({ auditLog: [entry, ...state.auditLog] }));
    const supabase = getSupabaseClient();
    if (supabase) supabase.from('audit_log').insert(toSnakeCase(entry)).then(({ error }) => {
      if (error) console.warn('[store] addAuditLog Supabase write failed:', error.message);
    });
    // Note: triggerAuditLog proxy call removed — was causing 403 (missing RLS INSERT policy)
    // and 502 (n8n workflow failure). The direct Supabase insert above is sufficient.
  },

  addDocumentChaseLog: (entry) => {
    set((state) => ({ documentChaseLog: [entry, ...state.documentChaseLog] }));
    const supabase = getSupabaseClient();
    if (supabase) supabase.from('document_chase_log').insert(toSnakeCase(entry)).then(({ error }) => {
      if (error) console.warn('[store] addDocumentChaseLog Supabase write failed:', error.message);
    });
  },

  updateClient: (id, updates) => {
    const prev = get().clients.find(c => c.id === id);
    set((state) => ({
      clients: state.clients.map(c =>
        c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
      ),
    }));
    const supabase = getSupabaseClient();
    if (supabase) supabase.from('clients').update(toSnakeCase(updates)).eq('id', id).then(({ error }) => {
      if (error) {
        console.warn('[store] updateClient Supabase write failed:', error.message);
        set((state) => ({
          clients: state.clients.map(c => c.id === id ? prev : c),
        }));
      }
    });
  },

  assignStaffToClient: async (clientId, staffEmail) => {
    const prev = get().clients.find(c => c.id === clientId);
    const prevAssignedTo = prev?.assignedTo;

    set((state) => ({
      clients: state.clients.map(c =>
        c.id === clientId ? { ...c, assignedTo: staffEmail || '', updatedAt: new Date().toISOString() } : c
      ),
    }));

    const client = get().clients.find(c => c.id === clientId);
    if (!client) return;

    try {
      await triggerClientAssignment({
        clientId,
        clientName: client.name,
        assignedTo: staffEmail || '',
      });
      await get().refresh();
      get().addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: staffEmail ? 'assigned_staff' : 'unassigned_staff',
        entity_type: 'client',
        entity_name: client.name,
        user: 'CA',
        new_value: staffEmail || '',
      });
    } catch {
      set((state) => ({
        clients: state.clients.map(c =>
          c.id === clientId ? { ...c, assignedTo: prevAssignedTo || '', updatedAt: c.updatedAt } : c
        ),
      }));
      throw new Error('Failed to save assignment');
    }
  },

  updateComplianceItem: (id, updates) => {
    const prev = get().complianceItems.find(i => i.id === id);
    set((state) => ({
      complianceItems: state.complianceItems.map(item =>
        item.id === id ? { ...item, ...updates } : item
      ),
    }));
    const supabase = getSupabaseClient();
    if (supabase) supabase.from('compliance_items').update(toSnakeCase(updates)).eq('id', id).then(({ error }) => {
      if (error) {
        console.warn('[store] updateComplianceItem Supabase write failed:', error.message);
        set((state) => ({
          complianceItems: state.complianceItems.map(item => item.id === id ? prev : item),
        }));
      }
    });
  },
}));

export default useAppStore;
