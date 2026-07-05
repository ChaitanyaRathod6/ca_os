export const ACT_MAP = {
  'Sec 61': 'GST',
  'Sec 73': 'GST',
  'Sec 74': 'GST',
  'Sec 122': 'GST',
  'Sec 70': 'GST',
  'Sec 143(1)': 'IT',
  'Sec 143(2)': 'IT',
  'Sec 144': 'IT',
  'Sec 156': 'IT',
  'Sec 271(1)(c)': 'IT',
  'Sec 271F': 'IT',
  'Sec 139(9)': 'IT',
  'Sec 132': 'IT',
  'Sec 200A': 'TDS',
};

export const AUTHORITY = {
  GST: {
    dept: ['GOVERNMENT OF INDIA', 'GOODS & SERVICES TAX'],
    officer: 'Proper Officer / Superintendent',
    jurisdiction: 'CGST Commissionerate',
  },
  IT: {
    dept: ['GOVERNMENT OF INDIA', 'MINISTRY OF FINANCE', 'INCOME TAX DEPARTMENT'],
    officer: 'Assessing Officer',
    jurisdiction: 'Ward [Jurisdiction]',
  },
  TDS: {
    dept: ['GOVERNMENT OF INDIA', 'MINISTRY OF FINANCE', 'INCOME TAX DEPARTMENT'],
    officer: 'TDS Officer / Assessing Officer',
    jurisdiction: 'TDS Circle',
  },
};

export const SUBJECT_LINES = {
  Scrutiny: 'Notice for Scrutiny under',
  Intimation: 'Intimation under',
  Demand: 'Notice of Demand under',
  'Show Cause': 'Show Cause Notice under',
  Penalty: 'Penalty Notice under',
  Summons: 'Summons under',
  'Defective Return': 'Notice of Defective Return under',
  Assessment: 'Notice of Best Judgment Assessment under',
  Search: 'Notice regarding Search & Seizure under',
};

export const DETAIL_INTROS = {
  Scrutiny: '. Upon verification of your returns, the following discrepancies have been noted: ',
  Intimation: '. The following adjustment has been proposed: ',
  Demand: '. The following demand has been raised: ',
  'Show Cause': '. It has been alleged that: ',
  Penalty: '. Penalty proceedings have been initiated on the following grounds: ',
  Summons: '. You are hereby required to comply with: ',
  'Defective Return': '. The following defect has been identified in your return: ',
  Assessment: '. Best judgment assessment is proposed on the following basis: ',
  Search: '. In connection with the search proceedings, the following has been noted: ',
};

export const PDF_INTRO = {
  Scrutiny: 'This is to inform you that upon verification of your filed returns, it has been observed that',
  Intimation: 'This is to inform you that the Central Processing Centre has processed your return and the following intimation is issued',
  Demand: 'This is to inform you that a demand has been determined as payable by you as per the following particulars',
  'Show Cause': 'Whereas it appears that you have contravened the provisions of the Act, you are hereby called upon to show cause',
  Penalty: 'Whereas penalty proceedings have been initiated against you, you are hereby given an opportunity of being heard',
  Summons: 'Whereas your attendance is required in connection with proceedings under the Act, you are hereby summoned to appear',
  'Defective Return': 'Whereas the return filed by you is considered defective for the following reasons, you are hereby given an opportunity to rectify',
  Assessment: 'Whereas you have failed to comply with the notice issued, it is proposed to complete the assessment to the best of judgment',
  Search: 'Whereas a search and seizure operation was conducted at your premises, you are hereby required to furnish the following',
};

const S = (name, designation, firm) => `${name}\n${designation}\n${firm}`;

export const DRAFT_TEMPLATES = {
  GST_Scrutiny: (notice, signatory) =>
    `Dear ${AUTHORITY.GST.officer},\n\n` +
    `In reference to the notice under ${notice.section} for ${notice.client}, we submit our response as under.\n\n` +
    `The discrepancies observed pertain to ITC claimed under GSTR-3B versus GSTR-2A for the period under review. These differences arise primarily due to vendor invoices appearing in GSTR-2A of subsequent tax periods or vendor non-filing.\n\n` +
    `We respectfully request that the matter be dropped and the return accepted as filed.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  GST_ShowCause: (notice, signatory) =>
    `Dear ${AUTHORITY.GST.officer},\n\n` +
    `In reference to the Show Cause Notice under ${notice.section} for ${notice.client}, we submit our reply as under.\n\n` +
    `The allegations made in the SCN are denied. The classification adopted by the assessee is in accordance with the prevailing GST rate notifications and advance rulings. The tax has been correctly paid and there is no short payment as alleged.\n\n` +
    `We request that the SCN be dropped and personal hearing be granted before any adverse order is passed.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  GST_Penalty: (notice, signatory) =>
    `Dear ${AUTHORITY.GST.officer},\n\n` +
    `In reference to the penalty notice under ${notice.section} for ${notice.client}, we submit our reply.\n\n` +
    `The assessee had reasonable cause for the non-compliance and no malafide intent is attributable. We request that penalty be waived under the provisions of the Act considering the bonafide conduct of the assessee.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  GST_Summons: (notice, signatory) =>
    `Dear ${AUTHORITY.GST.officer},\n\n` +
    `In reference to the summons under ${notice.section} for ${notice.client}, we acknowledge receipt and confirm that the required documents and evidence are being compiled.\n\n` +
    `We seek an adjournment and request a revised date for personal appearance to enable us to produce complete records.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  IT_Scrutiny: (notice, signatory) =>
    `Dear ${AUTHORITY.IT.officer},\n\n` +
    `In reference to the scrutiny notice under ${notice.section} for ${notice.client} for the relevant assessment year, we submit our response.\n\n` +
    `The variations pointed out in the notice are duly explained in the accompanying reconciliation. All income has been correctly disclosed and the return reflects the true state of affairs.\n\n` +
    `We request that the scrutiny be closed with no adverse inference.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  IT_Intimation: (notice, signatory) =>
    `Dear ${AUTHORITY.IT.officer},\n\n` +
    `In reference to the intimation under ${notice.section} for ${notice.client} for AY 2025-26, we submit our response.\n\n` +
    `The adjustment proposed in the intimation arises from a mismatch in TDS/advance tax credits. The credits claimed are verifiable from Form 26AS and the computation is in accordance with the provisions of the Act.\n\n` +
    `We request that the intimation be revised and the correct refund/demand be determined.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  IT_Demand: (notice, signatory) =>
    `Dear ${AUTHORITY.IT.officer},\n\n` +
    `In reference to the notice of demand under ${notice.section} for ${notice.client}, we submit our response and request a stay of demand.\n\n` +
    `The demand arises from an arithmetical error / incorrect computation. The correct tax liability, as per the books of account, has been fully discharged.\n\n` +
    `We request that the demand be rectified under the relevant provisions.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  IT_Penalty: (notice, signatory) =>
    `Dear ${AUTHORITY.IT.officer},\n\n` +
    `In reference to the penalty notice under ${notice.section} for ${notice.client}, we submit our reply.\n\n` +
    `The assessee had reasonable cause and no concealment or furnishing of inaccurate particulars is attributable. We rely on the judicial precedents where bonafide omissions have been held not to attract penalty. The assessee has cooperated fully with the department.\n\n` +
    `We request that penalty proceedings be dropped.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  IT_Summons: (notice, signatory) =>
    `Dear ${AUTHORITY.IT.officer},\n\n` +
    `In reference to the summons under ${notice.section} for ${notice.client}, we acknowledge receipt and undertake to produce all requisitioned documents on the appointed date.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  IT_DefectiveReturn: (notice, signatory) =>
    `Dear ${AUTHORITY.IT.officer},\n\n` +
    `In reference to the notice under ${notice.section} for ${notice.client}, we submit that the defect has been rectified and the corrected return is being filed. The omission was inadvertent and we regret the inconvenience caused.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  IT_Assessment: (notice, signatory) =>
    `Dear ${AUTHORITY.IT.officer},\n\n` +
    `In reference to the assessment notice under ${notice.section} for ${notice.client}, we object to the proposed best judgment assessment.\n\n` +
    `The assessee has maintained complete books of account and all primary evidence is available for verification. We request that an opportunity be granted to produce the books and regular assessment be completed.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  IT_Search: (notice, signatory) =>
    `Dear ${AUTHORITY.IT.officer},\n\n` +
    `In reference to the notice under ${notice.section} for ${notice.client} issued post search and seizure proceedings, we submit our reply.\n\n` +
    `The assessee is cooperating fully with the investigation and all requisitioned documents have been produced. We request that no coercive action be taken pending completion of assessment.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,

  TDS_Demand: (notice, signatory) =>
    `Dear ${AUTHORITY.TDS.officer},\n\n` +
    `In reference to the demand notice under ${notice.section} for ${notice.client}, we submit our response.\n\n` +
    `The demand pertains to late filing fees / short deduction of TDS. The TDS has been correctly deducted and deposited in accordance with the provisions of the Act. Any shortfall, if at all, is de-minimis and attributable to bonafide computational errors.\n\n` +
    `We request that the demand be rectified.\n\n` +
    `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`,
};

const DEFAULT_DRAFT = (notice, signatory, act) =>
  `Dear ${AUTHORITY[act].officer},\n\n` +
  `In reference to the notice under ${notice.section} for ${notice.client}, we submit our response.\n\n` +
  `The assessee is in the process of compiling the requisite information and shall make a detailed submission shortly.\n\n` +
  `We request an extension of time, if permissible, to file a comprehensive reply.\n\n` +
  `Yours faithfully,\n${S(signatory.name, signatory.designation, signatory.firm)}`;

export const getDraft = (notice, signatory) => {
  const act = ACT_MAP[notice.section] || 'IT';
  const key = `${act}_${notice.type.replace(/\s+/g, '')}`;
  const template = DRAFT_TEMPLATES[key];
  return template ? template(notice, signatory) : DEFAULT_DRAFT(notice, signatory, act);
};

const DEFAULT_SIGNATORY = { name: 'Sanjay Agarwal', designation: 'Partner', firm: 'CA Practice' };

export const getSignatory = () => {
  try {
    const stored = localStorage.getItem('firmSignatory');
    if (stored) return JSON.parse(stored);
  } catch { /* ignore parse errors */ }
  return DEFAULT_SIGNATORY;
};
