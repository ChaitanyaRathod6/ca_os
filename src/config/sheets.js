export const SHEET_ID = '1_SfnQkdAIuNFMGJTi4I0pHdfA4EwaDIb3XZpZYe-9M0';
export const PUB_SHEET_ID = '2PACX-1vTtVaSSZdpW_ti6Mz9jNqxM8DJK8RaaxjejxxMOU68ZQOzDlgbile5cub_mn2uK65cmwn8Vya2pd2MS';

export const SHEET_GIDS = {
  clients:              '501268765',
  complianceItems:      '397389916',
  notices:              '664138993',
  documents:            '1432980608',
  misReports:           '1136148940',
  invoices:             '97546527',
  regulatoryUpdates:    '672189500',
  firmSettings:         '1952093758',
  firmBilling:          '110651398',
  gstReconRuns:         '834894622',
  serviceSubscriptions: '1913334534',
  auditLog:             '1475005181',
  billingLedger:        '984565601',
  documentChaseLog:     '208131635',
  gstReconDetails:      '436570491',
  noticeResponseLog:    '1068549989',
  saveDraft:            '809940691',
  staffPerformance:     '1060673074',
  staff:                '1419389854',
  systemHealth:         '210775379',
};

export const COLUMN_MAPPINGS = {
  clients: {
    openNotices: (v) => parseInt(v, 10) || 0,
    services: (v) => {
      if (Array.isArray(v)) return v;
      if (typeof v === 'string') {
        try { const parsed = JSON.parse(v); if (Array.isArray(parsed)) return parsed; } catch {}
        return v.split(';').filter(Boolean);
      }
      return [];
    },
  },
  complianceItems: {},
  notices: {},
  documents: {},
  misReports: {
    highlights: (v) => (typeof v === 'string' ? v.split(';').filter(Boolean) : Array.isArray(v) ? v : []),
  },
  invoices: {
    amount: (v) => parseInt(v, 10) || 0,
    taxAmount: (v) => parseInt(v, 10) || 0,
  },
  regulatoryUpdates: {
    affected: (v) => parseInt(v, 10) || 0,
  },
  firmSettings: {},
  firmBilling: {
    credits_used: (v) => parseInt(v, 10) || 0,
    credits_total: (v) => parseInt(v, 10) || 0,
    billed_amount: (v) => parseInt(v, 10) || 0,
    rate_per_credit: (v) => parseInt(v, 10) || 0,
  },
  gstReconRuns: {
    itc_at_risk: (v) => parseInt(v, 10) || 0,
    matched_count: (v) => parseInt(v, 10) || 0,
    mismatched_count: (v) => parseInt(v, 10) || 0,
    gstr2b_count: (v) => parseInt(v, 10) || 0,
    books_count: (v) => parseInt(v, 10) || 0,
    duration_sec: (v) => parseInt(v, 10) || 0,
  },
  serviceSubscriptions: {
    price: (v) => parseInt(v, 10) || 0,
  },
  gstReconDetails: {
    taxable_value: (v) => parseInt(v, 10) || 0,
    tax_amount: (v) => parseInt(v, 10) || 0,
    books_amount: (v) => parseInt(v, 10) || 0,
    books_tax: (v) => parseInt(v, 10) || 0,
    difference: (v) => parseInt(v, 10) || 0,
  },
  documentChaseLog: {},
  noticeResponseLog: {},
  billingLedger: {
    amount: (v) => parseInt(v, 10) || 0,
    tax: (v) => parseInt(v, 10) || 0,
    total: (v) => parseInt(v, 10) || 0,
  },
  staffPerformance: {
    filed_count: (v) => parseInt(v, 10) || 0,
    pending_count: (v) => parseInt(v, 10) || 0,
    overdue_count: (v) => parseInt(v, 10) || 0,
    notices_responded: (v) => parseInt(v, 10) || 0,
    score: (v) => parseInt(v, 10) || 0,
  },
  staff: {},
  systemHealth: {},
  auditLog: {},
};