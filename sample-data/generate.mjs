import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const OUTPUT_DIR = join(import.meta.dirname, 'output');
if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR);

function csvEscape(val) {
  if (val === null || val === undefined) return '';
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function writeCsv(filename, columns, rows) {
  const lines = [columns.join(',')];
  for (const row of rows) {
    lines.push(columns.map((c) => csvEscape(row[c])).join(','));
  }
  const filepath = join(OUTPUT_DIR, filename);
  writeFileSync(filepath, lines.join('\n'), 'utf-8');
  return filepath;
}

const pick = (arr, n) => {
  const result = [];
  for (let i = 0; i < n; i++) {
    result.push(arr[Math.floor(Math.random() * arr.length)]);
  }
  return result;
};

function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randFloat(min, max, decimals = 2) { return (Math.random() * (max - min) + min).toFixed(decimals); }

// ============================================================================
// SHARED POOLS
// ============================================================================
const firstNames = [
  'Ramesh', 'Suresh', 'Mahesh', 'Naresh', 'Deepak', 'Rajesh', 'Vikram', 'Anil', 'Sunil', 'Manish',
  'Amit', 'Rohit', 'Karan', 'Gaurav', 'Pradeep', 'Nitin', 'Sandeep', 'Vivek', 'Arun', 'Kunal',
  'Priya', 'Neha', 'Anjali', 'Pooja', 'Divya', 'Shweta', 'Ritu', 'Megha', 'Swati', 'Kavita',
  'Sanjay', 'Alok', 'Hemant', 'Ashok', 'Rajiv', 'Sudhir', 'Manohar', 'Dinesh', 'Harish', 'Lalit',
  'Rekha', 'Nidhi', 'Preeti', 'Rashmi', 'Seema', 'Sonal', 'Bhavna', 'Deepa', 'Madhu', 'Ruchi',
];

const lastNames = [
  'Sharma', 'Patel', 'Singh', 'Gupta', 'Kumar', 'Jain', 'Mehta', 'Agarwal', 'Reddy', 'Nair',
  'Verma', 'Yadav', 'Chopra', 'Bose', 'Sen', 'Das', 'Rao', 'Iyer', 'Menon', 'Joshi',
  'Thakur', 'Saxena', 'Mishra', 'Pandey', 'Tiwari', 'Dubey', 'Malhotra', 'Kapoor', 'Kohli', 'Bhatia',
  'Naidu', 'Chauhan', 'Rathore', 'Shetty', 'Hegde', 'Pillai', 'Choudhury', 'Banerjee', 'Mukherjee', 'Chatterjee',
];

const cities = [
  'Mumbai, Maharashtra', 'Pune, Maharashtra', 'Nashik, Maharashtra', 'Nagpur, Maharashtra', 'Thane, Maharashtra',
  'Bengaluru, Karnataka', 'Mysuru, Karnataka', 'Hubli, Karnataka', 'Mangalore, Karnataka', 'Belagavi, Karnataka',
  'Chennai, Tamil Nadu', 'Coimbatore, Tamil Nadu', 'Madurai, Tamil Nadu', 'Salem, Tamil Nadu', 'Tiruchirappalli, Tamil Nadu',
  'Hyderabad, Telangana', 'Warangal, Telangana', 'Nizamabad, Telangana', 'Karimnagar, Telangana', 'Khammam, Telangana',
  'Kolkata, West Bengal', 'Howrah, West Bengal', 'Durgapur, West Bengal', 'Siliguri, West Bengal', 'Asansol, West Bengal',
  'Ahmedabad, Gujarat', 'Surat, Gujarat', 'Vadodara, Gujarat', 'Rajkot, Gujarat', 'Bhavnagar, Gujarat',
  'Jaipur, Rajasthan', 'Jodhpur, Rajasthan', 'Udaipur, Rajasthan', 'Kota, Rajasthan', 'Bikaner, Rajasthan',
  'Lucknow, Uttar Pradesh', 'Kanpur, Uttar Pradesh', 'Agra, Uttar Pradesh', 'Varanasi, Uttar Pradesh', 'Meerut, Uttar Pradesh',
  'Indore, Madhya Pradesh', 'Bhopal, Madhya Pradesh', 'Jabalpur, Madhya Pradesh', 'Gwalior, Madhya Pradesh', 'Ujjain, Madhya Pradesh',
  'Patna, Bihar', 'Gaya, Bihar', 'Bhagalpur, Bihar', 'Muzaffarpur, Bihar', 'Munger, Bihar',
];

const areas = [
  'MG Road', 'SP Road', 'Brigade Road', 'Park Street', 'Hazratganj', 'Banjara Hills', 'Connaught Place',
  'Marine Drive', 'Linking Road', 'FC Road', 'JM Road', 'MI Road', 'Residency Road', 'Commercial Street',
  'Koramangala', 'Indiranagar', 'Jayanagar', 'Whitefield', 'HSR Layout', 'BTM Layout',
  'Ashok Nagar', 'Nehru Place', 'Lajpat Nagar', 'Saket', 'Malad', 'Andheri', 'Bandra', 'Dadar',
  'T Nagar', 'Anna Nagar', 'Velachery', 'Adyar', 'Besant Nagar', 'Guindy', 'Porur',
];

const firmTypes = ['Trading Co', 'Enterprises', 'Industries', 'Solutions', 'Services', 'Consultants',
  'Associates', '& Sons', '& Co.', 'Exporters', 'Agencies', 'Traders', 'LLP', 'Pvt Ltd', 'Corp', 'Distributors'];

const gstServices = ['gst', 'itr', 'audit', 'tds', 'roc'];
const tallyOptions = ['connected', 'connected', 'connected', 'disconnected'];

function generateGstin() {
  const stateCode = String(randInt(1, 38)).padStart(2, '0');
  const chars = 'ABCDEFGHKLMNPQRSTUVWXYZ';
  const alpha = () => chars[randInt(0, chars.length - 1)];
  return `${stateCode}${alpha()}${alpha()}${alpha()}${alpha()}${alpha()}${randInt(1000, 9999)}${alpha()}1Z${alpha()}`;
}

function generatePan(gstin) {
  return gstin.substring(2, 12);
}

function generatePhone() {
  return '9' + Array.from({ length: 9 }, () => randInt(0, 9)).join('');
}

function dateAdd(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function randomDate(start, end) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return new Date(s + Math.random() * (e - s)).toISOString().split('T')[0];
}

// ============================================================================
// 1. CLIENTS (50 records)
// ============================================================================
const clients = [];
const usedNames = new Set();
const crValues = [0.8, 1.2, 1.5, 2.1, 2.5, 3.4, 4.1, 5.6, 6.4, 7.2, 8.5, 9.2, 11.0, 12.4, 14.8, 15.2, 18.5, 22.0, 45.5];
for (let i = 1; i <= 50; i++) {
  let name;
  do {
    const fn = firstNames[randInt(0, firstNames.length - 1)];
    const ln = lastNames[randInt(0, lastNames.length - 1)];
    const ft = firmTypes[randInt(0, firmTypes.length - 1)];
    name = `${fn} ${ln} ${ft}`;
  } while (usedNames.has(name));
  usedNames.add(name);

  const city = cities[i - 1] || cities[randInt(0, cities.length - 1)];
  const area = areas[randInt(0, areas.length - 1)];
  const gstin = generateGstin();
  const pan = generatePan(gstin);
  const phone = generatePhone();
  const services = pick(gstServices, randInt(1, 4));
  const deadline = randomDate('2026-06-01', '2026-12-31');
  const openNotices = randInt(0, 4);
  const tallyStatus = tallyOptions[randInt(0, tallyOptions.length - 1)];
  const email = name.toLowerCase().replace(/[^a-z]/g, '').substring(0, 15) + '@' + ['gmail.com', 'yahoo.in', 'outlook.com', 'company.com'][randInt(0, 3)];
  const address = randInt(1, 120) + ', ' + area + ', ' + city;
  const turnover = `₹ ${crValues[randInt(0, crValues.length - 1)]} Cr`;

  clients.push({
    id: String(i),
    name,
    gstin,
    pan,
    nextDeadline: deadline,
    openNotices: String(openNotices),
    services: services.join(';'),
    tallyStatus,
    ownerPhone: phone,
    email,
    address,
    turnover,
    createdAt: randomDate('2024-01-01', '2026-01-01'),
    updatedAt: randomDate('2026-01-01', '2026-06-20'),
  });
}

// ============================================================================
// 2. COMPLIANCE ITEMS (50 records)
// ============================================================================
const returnTypes = [
  'GSTR-1', 'GSTR-3B', 'GSTR-9', 'GSTR-9C',
  'ITR-3', 'ITR-4', 'ITR-5', 'ITR-6', 'ITR-7',
  'TDS (Form 24Q)', 'TDS (Form 26Q)', 'TDS (Form 27Q)',
  'ROC AOC-4', 'ROC MGT-7', 'ROC DIR-3 KYC', 'ROC DPT-3',
  'PT Returns', 'LUT Renewal',
];
const compOwners = ['Rahul', 'Priya', 'Amit', 'Neha', 'Vikram', 'Anjali'];
const compStatuses = ['pending', 'filed', 'pending', 'pending', 'filed', 'pending'];
const compNotes = [
  'Waiting for sales register from client.',
  'GSTR-2B reconciliation pending.',
  'Data collection in progress.',
  'Filed successfully. ARN acknowledged.',
  'Client uploading data to shared drive.',
  'Challans verifying.',
  'Books not finalized.',
  'Not started.',
  'B2B invoices missing GSTIN.',
  'Tax audit pending.',
  'Annual reconciliation.',
  'ITC mismatch identified.',
  'Salary TDS filed.',
  'Client unresponsive.',
  'Ready for filing.',
  'Awaiting bank statement.',
  'Partnership deed required.',
  'Reconciliation of input credit needed.',
  'Export invoices under verification.',
  'Pending director KYC.',
];

const complianceItems = [];
for (let i = 1; i <= 50; i++) {
  const client = clients[randInt(0, clients.length - 1)];
  const rt = returnTypes[randInt(0, returnTypes.length - 1)];
  const status = compStatuses[randInt(0, compStatuses.length - 1)];
  const owner = compOwners[randInt(0, compOwners.length - 1)];
  const dueDate = randomDate('2026-06-01', '2026-12-31');
  const notes = compNotes[randInt(0, compNotes.length - 1)];

  complianceItems.push({
    id: 'c' + i,
    client: client.name,
    clientId: client.id,
    returnType: rt,
    dueDate,
    status,
    owner,
    notes,
    createdAt: randomDate('2026-04-01', '2026-06-15'),
    updatedAt: randomDate('2026-05-01', '2026-06-20'),
  });
}

// ============================================================================
// 3. NOTICES (50 records)
// ============================================================================
const noticeTypes = ['Scrutiny', 'Intimation', 'Demand', 'Show Cause', 'Penalty', 'Summons', 'Defective Return', 'Assessment', 'Search'];
const noticeSections = [
  'Sec 61', 'Sec 73', 'Sec 74', 'Sec 122', 'Sec 70',
  'Sec 143(1)', 'Sec 143(2)', 'Sec 144', 'Sec 156', 'Sec 271(1)(c)', 'Sec 271F',
  'Sec 139(9)', 'Sec 132', 'Sec 200A',
];
const noticeStatuses = ['new', 'new', 'in_review', 'in_review', 'drafted'];
const noticeDetails = [
  'Scrutiny of returns for FY 23-24. Mismatch in ITC claimed in GSTR-3B vs GSTR-2A.',
  'Intimation under section 143(1). Demand raised due to mismatch in TDS credit.',
  'Notice of demand for penalty under section 271F for late filing.',
  'SCN for short payment of tax due to incorrect classification of services.',
  'Audit report not filed along with return.',
  'Notice for limited scrutiny regarding large cash deposits.',
  'Concealment of income notice.',
  'Adjustment of refund against outstanding demand.',
  'SCN for fraud / suppression of facts.',
  'Summons to appear and produce evidence.',
  'Mismatch in GSTR-1 and GSTR-3B.',
  'Late filing fee for TDS return.',
  'Arithmetical error correction.',
  'Best judgment assessment notice.',
  'Penalty for issuing invoice without supply.',
  'Scrutiny regarding agricultural income exemption.',
  'Demand for assessment year 24-25.',
  'Reversal of ITC due to non-payment to vendor within 180 days.',
  'Follow-up notice post search and seizure.',
  'Tax calculation mismatch.',
];

const notices = [];
for (let i = 1; i <= 50; i++) {
  const client = clients[randInt(0, clients.length - 1)];
  const type = noticeTypes[randInt(0, noticeTypes.length - 1)];
  const section = noticeSections[randInt(0, noticeSections.length - 1)];
  const dueDate = randomDate('2026-06-01', '2026-09-30');
  const status = noticeStatuses[randInt(0, noticeStatuses.length - 1)];
  const details = noticeDetails[randInt(0, noticeDetails.length - 1)];

  notices.push({
    id: 'n' + i,
    client: client.name,
    clientId: client.id,
    type,
    section,
    dueDate,
    status,
    details,
    receivedDate: randomDate('2026-04-01', '2026-06-15'),
    assignedTo: compOwners[randInt(0, compOwners.length - 1)],
    priority: ['High', 'Medium', 'Low'][randInt(0, 2)],
  });
}

// ============================================================================
// 4. DOCUMENTS (50 records)
// ============================================================================
const docTypes = [
  'Purchase Invoices', 'Bank Statement', 'Salary Register', 'Sales Invoices', 'Cash Book',
  'Toll Receipts', 'Inventory Ledger', 'Form 16', 'Fuel Bills', 'Import BOE',
  'Export Invoices', 'Electricity Bill', 'GSTR-2A JSON', 'Sub-contractor Bills',
  'Credit Card Stmt', 'Courier Receipts', 'Shipping Bills', 'Foreign Inward Remittance',
  'FSSAI License', 'Property Tax Receipt', 'Insurance Policy', 'Loan Statement',
  'Fixed Asset Register', 'Stock Summary', 'Debtors Ledger',
];
const docStatuses = ['Requested', 'Requested', 'Missing', 'Missing', 'Received', 'Received'];

const documents = [];
for (let i = 1; i <= 50; i++) {
  const client = clients[randInt(0, clients.length - 1)];
  const docType = docTypes[randInt(0, docTypes.length - 1)];
  const status = docStatuses[randInt(0, docStatuses.length - 1)];
  const requestedDate = randomDate('2026-05-20', '2026-06-10');
  const lastFollowUp = dateAdd(requestedDate, randInt(1, 7));

  documents.push({
    id: 'd' + i,
    client: client.name,
    clientId: client.id,
    docType,
    status,
    requestedDate,
    lastFollowUp,
    period: ['Apr 2026', 'May 2026', 'Jun 2026', 'Q1 FY26-27', 'FY 25-26'][randInt(0, 4)],
    notes: ['Urgent', 'Followed up twice', 'Partial received', 'Client acknowledged', ''][randInt(0, 4)],
  });
}

// ============================================================================
// 5. MIS REPORTS (50 records)
// ============================================================================
const misPeriods = ['Apr 2026', 'May 2026', 'Jun 2026', 'Q1 FY27', 'Mar 2026'];
const misStatuses = ['draft', 'sent', 'sent', 'sent', 'draft'];
const misHighlightPools = [
  'Revenue up X% MoM', 'Receivables cycle increased by X days', 'Working capital ratio healthy',
  'Inventory turnover decreased', 'Cash flow tightly constrained', 'Fuel expenses optimized by X%',
  'EBITDA margin stable at X%', 'Debt service coverage ratio improved', 'Material costs variance +X%',
  'Sales volume flat', 'Marketing ROI increased', 'Cash reserves adequate', 'Gold price volatility',
  'Festive season advance bookings up', 'Security overheads reduced', 'Client acquisition cost reduced',
  'Employee attrition rate at X%', 'Software licensing costs optimized', 'Export volume surged X%',
  'Freight rates impacted net realization', 'Forex gains recorded', 'Service revenue overtook sales',
  'Inventory holding period reduced', 'Net profit margin at X%', 'Occupancy rate dropped',
  'Cost of goods sold decreased', 'Operating expenses within budget', 'Net income growth of X%',
  'Raw material prices stabilized', 'New outlet contributed X% to revenue', 'R&D spend increased',
  'Patent filing completed', 'Seed funding round closed', 'Fleet utilization at X%',
  'Auction prices favorable', 'Warehouse capacity fully utilized', 'Online sales channel grew X%',
  'Government tender secured', 'Distribution network expanded',
];

const misReports = [];
for (let i = 1; i <= 50; i++) {
  const client = clients[randInt(0, clients.length - 1)];
  const period = misPeriods[randInt(0, misPeriods.length - 1)];
  const status = misStatuses[randInt(0, misStatuses.length - 1)];
  const generatedDate = randomDate('2026-06-01', '2026-06-20');
  const highlights = pick(misHighlightPools, randInt(1, 3));

  misReports.push({
    id: 'm' + i,
    client: client.name,
    clientId: client.id,
    period,
    status,
    generatedDate,
    highlights: highlights.join(';'),
    sentTo: client.email,
    opened: ['Yes', 'Yes', 'No', 'Yes'][randInt(0, 3)],
    createdAt: randomDate('2026-06-01', '2026-06-20'),
  });
}

// ============================================================================
// 6. INVOICES (50 records)
// ============================================================================
const vendors = [
  'Reliance Digital', 'AWS India', 'Office World', 'Tata Steel', 'Infosys BPM',
  'Bombay Dyeing', 'Godrej Interio', 'Asian Paints', 'ITC Ltd', 'HUL',
  'Bajaj Electricals', 'Crompton', 'Havells', 'Voltas', 'Blue Star',
  'Dell India', 'HP India', 'Lenovo India', 'Samsung India', 'Microsoft India',
  'Google India', 'Oracle India', 'SAP India', 'Wipro', 'TCS',
];
const invoiceStatuses = ['extracted', 'extracted', 'extracted', 'approved', 'approved', 'rejected'];

const invoices = [];
for (let i = 1; i <= 50; i++) {
  const client = clients[randInt(0, clients.length - 1)];
  const vendor = vendors[randInt(0, vendors.length - 1)];
  const amount = parseInt(randFloat(5000, 500000, 0));
  const taxAmount = Math.round(amount * 0.18);
  const date = randomDate('2026-04-01', '2026-06-20');
  const status = invoiceStatuses[randInt(0, invoiceStatuses.length - 1)];

  invoices.push({
    id: String(i),
    client: client.name,
    clientId: client.id,
    vendor,
    amount: String(amount),
    taxAmount: String(taxAmount),
    date,
    status,
    invoiceNo: `INV-${randInt(1000, 9999)}-${String(randInt(1, 12)).padStart(2, '0')}`,
    vendorGstin: generateGstin(),
    category: ['Goods', 'Services', 'Capital', 'Expense'][randInt(0, 3)],
  });
}

// ============================================================================
// 7. REGULATORY UPDATES (50 records)
// ============================================================================
const updateTags = ['GST', 'Direct Tax', 'MCA', 'FEMA', 'SEBI', 'RBI', 'Customs', 'Labour Law'];
const updateTitles = [
  'Extension of GSTR-9/9C deadline', 'New TDS provisions under Sec 194Q', 'Mandatory dematerialisation of securities',
  'Changes in GST e-invoicing threshold', 'CBDT clarification on Sec 80G deductions', 'RBI circular on NPA classification',
  'New MSME payment rules', 'Update to Form DPT-3 filing', 'FEMA amendment for foreign investments',
  'SEBI disclosure requirements for listed entities', 'Customs duty rate revision', 'Labour law compliance update',
  'GST rate changes on specified goods', 'New audit report format (Form 3CD)', 'TCS provisions on foreign remittances',
  'ROC filing fee increase', 'Penalty waiver scheme announced', 'E-way bill validity change',
  'New PF withdrawal rules', 'ESOP taxation guidelines updated', 'GST input tax credit time limit change',
  'Vivad se Vishwas scheme 2.0', 'Filing deadline for Form 10-IC', 'Updated safe harbour rules',
  'New angel tax exemption notification',
];
const updateSummaries = [
  'The deadline for filing has been extended to 31st December 2026.',
  'Clarifications issued by CBDT regarding new provisions.',
  'Mandatory compliance requirement effective from next quarter.',
  'Threshold reduced from 500 Cr to 100 Cr for mandatory applicability.',
  'New circular providing relief to small taxpayers.',
  'Amendment to rules notified vide notification dated last week.',
  'Important compliance update affecting all registered entities.',
  'Supreme Court ruling on applicability of provisions.',
];

const regulatoryUpdates = [];
for (let i = 1; i <= 50; i++) {
  const tag = updateTags[randInt(0, updateTags.length - 1)];
  const date = randomDate('2026-01-01', '2026-06-20');
  const title = updateTitles[randInt(0, updateTitles.length - 1)];
  const summary = updateSummaries[randInt(0, updateSummaries.length - 1)];

  regulatoryUpdates.push({
    id: String(i),
    tag,
    date,
    title,
    summary,
    affected: String(randInt(2, 20)),
    source: ['CBDT', 'CBIC', 'MCA', 'RBI', 'SEBI', 'Notification'][randInt(0, 5)],
    referenceNo: `F.No.${randInt(100, 999)}/${randInt(10, 99)}/${randInt(2025, 2026)}-ITA`,
  });
}

// ============================================================================
// 8. FIRM SETTINGS (10 records)
// ============================================================================
const firmSettings = [
  { key: 'firm_name', value: 'CA Practice', description: 'Display name of the CA firm' },
  { key: 'firm_gstin', value: '27AAACA1234F1Z9', description: 'Firm GSTIN for invoice generation' },
  { key: 'firm_pan', value: 'AAACA1234F', description: 'Firm PAN' },
  { key: 'firm_address', value: '45, MG Road, Mumbai, Maharashtra 400001', description: 'Registered office address' },
  { key: 'signatory_name', value: 'Sanjay Agarwal', description: 'Name on letterheads and notices' },
  { key: 'signatory_designation', value: 'Partner', description: 'Designation of signatory' },
  { key: 'default_currency', value: 'INR', description: 'Default currency for invoices' },
  { key: 'whatsapp_enabled', value: 'true', description: 'WhatsApp integration status' },
  { key: 'tally_integration', value: 'setu', description: 'Tally connection mode' },
  { key: 'openai_key_configured', value: 'true', description: 'AI features enabled status' },
];

// ============================================================================
// 9. FIRM BILLING (12 monthly records)
// ============================================================================
const billingMonthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const firmBilling = [];
for (let i = 0; i < 12; i++) {
  firmBilling.push({
    month: `2026-${billingMonthNames[i]}`,
    credits_used: String(randInt(100, 400)),
    credits_total: '1000',
    billed_amount: String(randInt(1000, 5000)),
    status: i < 6 ? 'Paid' : 'Pending',
    invoice_no: i < 6 ? `CA-2026-${String(i + 1).padStart(3, '0')}` : '',
    plan: 'Professional',
    rate_per_credit: '10',
    payment_date: i < 6 ? randomDate('2026-01-05', '2026-06-20') : '',
    payment_mode: ['UPI', 'NEFT', 'RTGS', 'Cheque'][randInt(0, 3)],
  });
}

// ============================================================================
// 10. GST RECON RUNS (50 records)
// ============================================================================
const reconStatuses = ['completed', 'completed', 'completed', 'failed', 'in_progress'];
const reconClients = pick(clients, 20).map((c) => c.name);
const gstReconRuns = [];
for (let i = 1; i <= 50; i++) {
  const client = reconClients[randInt(0, reconClients.length - 1)];
  const period = misPeriods[randInt(0, misPeriods.length - 1)];
  const itcAtRisk = randInt(0, 150000);
  const matchedCount = randInt(50, 500);
  const mismatchedCount = randInt(5, 80);
  const status = reconStatuses[randInt(0, reconStatuses.length - 1)];

  gstReconRuns.push({
    id: 'r' + i,
    client,
    period,
    itc_at_risk: String(itcAtRisk),
    matched_count: String(matchedCount),
    mismatched_count: String(mismatchedCount),
    status,
    run_date: randomDate('2026-01-01', '2026-06-20'),
    gstr2b_count: String(matchedCount + mismatchedCount + randInt(0, 20)),
    books_count: String(matchedCount + randInt(0, 10)),
    duration_sec: String(randInt(5, 120)),
    triggered_by: compOwners[randInt(0, compOwners.length - 1)],
  });
}

// ============================================================================
// 11. SERVICE SUBSCRIPTIONS (50 records)
// ============================================================================
const servicePlans = [
  { service: 'GST Filing (Monthly)', price: 2000 },
  { service: 'GST Filing (Quarterly)', price: 5000 },
  { service: 'ITR Filing (Individual)', price: 1500 },
  { service: 'ITR Filing (Business)', price: 5000 },
  { service: 'TDS Return (Quarterly)', price: 3000 },
  { service: 'ROC Annual Filing', price: 8000 },
  { service: 'Audit Services', price: 25000 },
  { service: 'MIS Reporting', price: 4000 },
  { service: 'GST Reconciliation', price: 3500 },
  { service: 'Notice Reply Drafting', price: 2000 },
];
const subStatuses = ['Active', 'Active', 'Active', 'Active', 'Expired'];

const serviceSubscriptions = [];
for (let i = 1; i <= 50; i++) {
  const client = clients[randInt(0, clients.length - 1)];
  const plan = servicePlans[randInt(0, servicePlans.length - 1)];
  const startDate = randomDate('2025-06-01', '2026-05-01');
  const endDate = dateAdd(startDate, 365);
  const status = subStatuses[randInt(0, subStatuses.length - 1)];

  serviceSubscriptions.push({
    id: 's' + i,
    clientId: client.id,
    client: client.name,
    service: plan.service,
    price: String(plan.price),
    startDate,
    endDate,
    status,
    paymentStatus: ['Paid', 'Paid', 'Paid', 'Pending'][randInt(0, 3)],
    autoRenew: ['Yes', 'No'][randInt(0, 1)],
  });
}

// ============================================================================
// WRITE ALL CSVs
// ============================================================================
console.log('Generating CSV files...\n');

const sheets = [
  ['01_clients.csv', ['id', 'name', 'gstin', 'pan', 'nextDeadline', 'openNotices', 'services', 'tallyStatus', 'ownerPhone', 'email', 'address', 'turnover', 'createdAt', 'updatedAt'], clients],
  ['02_compliance_items.csv', ['id', 'client', 'clientId', 'returnType', 'dueDate', 'status', 'owner', 'notes', 'createdAt', 'updatedAt'], complianceItems],
  ['03_notices.csv', ['id', 'client', 'clientId', 'type', 'section', 'dueDate', 'status', 'details', 'receivedDate', 'assignedTo', 'priority'], notices],
  ['04_documents.csv', ['id', 'client', 'clientId', 'docType', 'status', 'requestedDate', 'lastFollowUp', 'period', 'notes'], documents],
  ['05_mis_reports.csv', ['id', 'client', 'clientId', 'period', 'status', 'generatedDate', 'highlights', 'sentTo', 'opened', 'createdAt'], misReports],
  ['06_invoices.csv', ['id', 'client', 'clientId', 'vendor', 'amount', 'taxAmount', 'date', 'status', 'invoiceNo', 'vendorGstin', 'category'], invoices],
  ['07_regulatory_updates.csv', ['id', 'tag', 'date', 'title', 'summary', 'affected', 'source', 'referenceNo'], regulatoryUpdates],
  ['08_firm_settings.csv', ['key', 'value', 'description'], firmSettings],
  ['09_firm_billing.csv', ['month', 'credits_used', 'credits_total', 'billed_amount', 'status', 'invoice_no', 'plan', 'rate_per_credit', 'payment_date', 'payment_mode'], firmBilling],
  ['10_gst_recon_runs.csv', ['id', 'client', 'period', 'itc_at_risk', 'matched_count', 'mismatched_count', 'status', 'run_date', 'gstr2b_count', 'books_count', 'duration_sec', 'triggered_by'], gstReconRuns],
  ['11_service_subscriptions.csv', ['id', 'client', 'clientId', 'service', 'price', 'startDate', 'endDate', 'status', 'paymentStatus', 'autoRenew'], serviceSubscriptions],
];

let totalRecords = 0;
let idx = 1;
for (const [filename, columns, rows] of sheets) {
  const filepath = writeCsv(filename, columns, rows);
  console.log(`[${idx}/11] ${filepath} (${rows.length} records)`);
  totalRecords += rows.length;
  idx++;
}

console.log(`\nDone! ${totalRecords} total records across 11 CSV files.`);
console.log(`Output directory: ${OUTPUT_DIR}`);