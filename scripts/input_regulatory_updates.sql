-- Auto-generated from Google Sheet export (regulatory updates)
-- IMPORTANT: your app's Updates page shows category badges (GST/MCA/Other) that
-- are missing. This data's category column is named 'tag', not 'category'.
-- That mismatch is very likely the root cause of the missing badges -- check your
-- frontend code for whichever field name it reads and make sure it matches 'tag'.
--
-- Also: id '2' appears TWICE with different data (MCA / dematerialisation vs
-- FEMA / e-way bill). Like the compliance_items sheet, 'id' is not reliably unique
-- here, so we generate a fresh id and keep the original as 'source_id'.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.regulatory_updates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id text,
    tag text,
    update_date date,
    title text NOT NULL,
    summary text,
    affected_clients integer,
    source text,
    reference_no text,
    analysis_report text,
    analysis_filename text
);

INSERT INTO public.regulatory_updates
  (source_id, tag, update_date, title, summary, affected_clients, source, reference_no, analysis_report, analysis_filename)
VALUES
  ('2', 'MCA', '2026-02-24', 'Mandatory dematerialisation of securities', 'Amendment to rules notified vide notification dated last week.', 19, 'RBI', 'F.No.276/86/2026-ITA', '# Regulatory Impact Analysis Report
**Update:** Mandatory dematerialisation of securities
**Source:** RBI
**Type:** MCA
**Date:** 2026-07-02

## AI Analysis
# Regulatory Impact Assessment: Mandatory Dematerialisation of Securities

## 1. Affected Client Types

The mandatory dematerialisation of securities primarily impacts the following client categories:

- **Private Limited Companies**: All private companies issuing securities will need to ensure compliance with dematerialisation requirements
- **Unlisted Public Companies**: These entities must mandatorily issue securities in demat form only
- **Corporate Investors**: Companies holding securities in other entities must convert physical holdings to electronic form
- **Individual Shareholders**: Promoters, directors, and KMPs holding securities in physical form must dematerialise their holdings
- **SME Sector**: Small and medium enterprises that have issued securities or plan capital raising activities
- **Start-ups**: Entities planning ESOP schemes or raising funds through equity/preference shares

## 2. Return Types Impacted

The following compliance filings and returns are affected:

- **MCA Filings**:
  - Form PAS-3 (Return of Allotment) requiring demat details
  - Form MGT-7 (Annual Return) with updated shareholding patterns
  - Form SH-7 (Alteration of Share Capital) reflecting demat conversions
  - DIR-3 KYC and DIR-12 (Appointment of Directors) linking demat accounts

- **Income Tax Compliance**:
  - Capital gains computation requiring demat statements
  - Tax audit reporting under Section 44AB with securities details
  - Form 26AS reconciliation with demat holdings

- **Other Regulatory Filings**:
  - RBI reporting for overseas investments
  - FEMA compliance for foreign shareholding
  - Stamp duty implications on transfer of dematerialised securities

## 3. Compliance Actions Needed

The CA firm should implement the following specific actions:

**Immediate Actions:**
- Conduct comprehensive review of all client companies shareholding patterns
- Identify clients with physical securities requiring conversion
- Prepare client advisory notes on dematerialisation requirements
- Update engagement letters to include demat compliance services

**Ongoing Actions:**
- Establish dedicated team for demat conversion assistance
- Develop standardised checklists for demat compliance verification
- Create templates for board resolutions approving dematerialisation
- Coordinate with Depository Participants (DPs) for smooth conversion
- Review and update internal audit procedures for securities verification
- Ensure proper documentation and record-keeping of demat conversions
- Monitor compliance deadlines and send periodic reminders to clients

**Advisory Services:**
- Guide clients on opening demat accounts with registered DPs
- Assist in preparation of necessary documents for conversion
- Advise on tax implications of dematerialisation
- Support in updating constitutional documents reflecting demat provisions

## 4. Risk Level: **HIGH**

The risk level is assessed as HIGH due to:
- Mandatory nature of compliance with potential penalties for non-compliance
- Impact on validity of share transfers if not in demat form
- Restrictions on further issue of securities in physical form
- Potential invalidity of corporate actions for non-compliant entities
- Risk of non-compliance affecting statutory audit opinions

## 5. Timeline

Based on typical MCA notification patterns:
- **Immediate Effect**: For new security issuances
- **Transition Period**: Usually 3-6 months for converting existing physical holdings
- **Critical Dates**: Monitor MCA website for specific compliance deadlines
- **Recommended Action**: Begin client communication within 15 days of notification

**Note**: Obtain and review the complete notification for specific timelines and exemptions, as this assessment is based on the summary provided.

---
Generated by Pucho AI Studio - CA Practice OS', 'impact_report_2_2026-07-02.md'),
  ('2', 'FEMA', '2026-06-06', 'E-way bill validity change', 'Mandatory compliance requirement effective from next quarter.', 4, 'Notification', 'F.No.238/72/2026-ITA', NULL, NULL),
  ('3', 'SEBI', '2026-01-30', 'New audit report format (Form 3CD)', 'The deadline for filing has been extended to 31st December 2026.', 4, 'SEBI', 'F.No.388/89/2026-ITA', NULL, NULL),
  ('4', 'Direct Tax', '2026-06-17', 'Extension of GSTR-9/9C deadline', 'The deadline for filing has been extended to 31st December 2026.', 9, 'RBI', 'F.No.150/38/2025-ITA', NULL, NULL),
  ('5', 'Customs', '2026-04-17', 'Update to Form DPT-3 filing', 'Supreme Court ruling on applicability of provisions.', 18, 'Notification', 'F.No.335/20/2025-ITA', NULL, NULL),
  ('6', 'MCA', '2026-01-28', 'TCS provisions on foreign remittances', 'Important compliance update affecting all registered entities.', 3, 'RBI', 'F.No.582/63/2025-ITA', NULL, NULL),
  ('7', 'Direct Tax', '2026-01-15', 'Penalty waiver scheme announced', 'Clarifications issued by CBDT regarding new provisions.', 19, 'RBI', 'F.No.705/99/2025-ITA', NULL, NULL),
  ('8', 'Labour Law', '2026-04-26', 'E-way bill validity change', 'Amendment to rules notified vide notification dated last week.', 6, 'MCA', 'F.No.542/85/2026-ITA', NULL, NULL),
  ('9', 'Labour Law', '2026-06-04', 'SEBI disclosure requirements for listed entities', 'Important compliance update affecting all registered entities.', 14, 'CBIC', 'F.No.418/94/2026-ITA', NULL, NULL),
  ('10', 'MCA', '2026-06-09', 'New angel tax exemption notification', 'Important compliance update affecting all registered entities.', 2, 'MCA', 'F.No.660/84/2025-ITA', NULL, NULL),
  ('11', 'Customs', '2026-02-27', 'ROC filing fee increase', 'New circular providing relief to small taxpayers.', 4, 'MCA', 'F.No.351/42/2025-ITA', NULL, NULL),
  ('12', 'RBI', '2026-01-23', 'RBI circular on NPA classification', 'New circular providing relief to small taxpayers.', 3, 'Notification', 'F.No.436/70/2026-ITA', NULL, NULL),
  ('13', 'RBI', '2026-04-29', 'Changes in GST e-invoicing threshold', 'Threshold reduced from 500 Cr to 100 Cr for mandatory applicability.', 19, 'SEBI', 'F.No.380/59/2026-ITA', NULL, NULL),
  ('14', 'SEBI', '2026-01-25', 'New MSME payment rules', 'Supreme Court ruling on applicability of provisions.', 18, 'CBIC', 'F.No.788/51/2025-ITA', NULL, NULL),
  ('15', 'FEMA', '2026-01-12', 'Extension of GSTR-9/9C deadline', 'Threshold reduced from 500 Cr to 100 Cr for mandatory applicability.', 14, 'CBIC', 'F.No.349/70/2025-ITA', NULL, NULL),
  ('16', 'MCA', '2026-05-22', 'TCS provisions on foreign remittances', 'The deadline for filing has been extended to 31st December 2026.', 19, 'Notification', 'F.No.160/63/2025-ITA', NULL, NULL),
  ('17', 'Labour Law', '2026-05-11', 'CBDT clarification on Sec 80G deductions', 'The deadline for filing has been extended to 31st December 2026.', 5, 'CBDT', 'F.No.214/70/2026-ITA', '# Regulatory Impact Analysis Report
**Update:** CBDT clarification on Sec 80G deductions
**Source:** CBDT
**Type:** Labour Law
**Date:** 2026-06-30

## AI Analysis
## Regulatory Impact Assessment: CBDT Clarification on Section 80G Deductions

### 1. **Affected Client Types**

The Section 80G clarification primarily impacts:

- **Individual taxpayers** claiming deductions for charitable donations under Section 80G
- **Hindu Undivided Families (HUFs)** making eligible charitable contributions
- **Charitable institutions and trusts** receiving donations and issuing 80G certificates
- **Corporate entities** making CSR contributions that may overlap with 80G provisions
- **High Net Worth Individuals (HNIs)** with significant charitable giving strategies
- **Salaried employees** claiming 80G deductions through employer declarations

Note: While SMEs and corporates as business entities cannot claim 80G deductions directly, their proprietors/directors in individual capacity are affected.

### 2. **Return Types Impacted**

The following compliance filings are directly affected:

- **ITR-1 (Sahaj)** - For individuals with salary income claiming 80G
- **ITR-2** - For individuals and HUFs with capital gains claiming charitable deductions
- **ITR-3** - For individuals with business income claiming 80G benefits
- **ITR-4** - For presumptive taxation cases with 80G claims
- **Form 10BD** - Audit report for charitable institutions
- **Form 12A/12AA** - Registration applications for charitable organizations
- **Revised Returns** - For taxpayers who need to correct 80G claims for previous years

### 3. **Compliance Actions Needed**

The CA firm should implement the following actions:

- **Client Communication**: Issue advisory notices to all individual and HUF clients about the extended deadline and its implications
- **Documentation Review**: Verify all 80G receipts and certificates for authenticity and compliance with new guidelines
- **System Updates**: Update tax computation software to incorporate the clarification parameters
- **Training Sessions**: Conduct internal training for tax teams on the clarifications nuances
- **Checklist Revision**: Update 80G verification checklists for ITR preparation
- **Donor Advisory**: Guide charitable institution clients on proper issuance of 80G certificates
- **Retroactive Review**: Identify clients who may benefit from filing revised returns based on the clarification

### 4. **Risk Level: MEDIUM**

The risk assessment is classified as Medium because:
- Non-compliance could lead to disallowance of deductions resulting in additional tax liability
- Interest and penalties may apply for incorrect claims
- However, the extended deadline provides adequate time for compliance
- The clarification nature suggests interpretation issues rather than new compliance burden

### 5. **Timeline**

- **Extended Deadline**: December 31, 2026
- **Immediate Actions**: Begin client communication by month-end
- **Implementation Phase**: Complete system updates within 30 days
- **Review Period**: Conduct client portfolio review within 60 days
- **Applicable Assessment Years**: Likely AY 2024-25 onwards (requires verification of notification)

### Recommendations

Given the extended timeline to December 2026, the firm has sufficient opportunity to ensure comprehensive compliance. Priority should be given to high-value individual clients and charitable institutions. The firm should also consider this as an opportunity to review and optimize clients tax planning strategies incorporating charitable giving.

*Note: There appears to be a classification discrepancy as Section 80G pertains to Income Tax rather than Labour Law. This should be verified and corrected in internal records.*

---
Generated by Pucho AI Studio - CA Practice OS', 'impact_report_17_2026-06-30.md'),
  ('18', 'SEBI', '2026-04-19', 'E-way bill validity change', 'Supreme Court ruling on applicability of provisions.', 18, 'MCA', 'F.No.208/73/2025-ITA', NULL, NULL),
  ('19', 'FEMA', '2026-06-07', 'ESOP taxation guidelines updated', 'The deadline for filing has been extended to 31st December 2026.', 15, 'RBI', 'F.No.337/96/2026-ITA', NULL, NULL),
  ('20', 'RBI', '2026-06-07', 'ROC filing fee increase', 'Supreme Court ruling on applicability of provisions.', 16, 'CBIC', 'F.No.455/25/2026-ITA', NULL, NULL),
  ('21', 'MCA', '2026-01-27', 'Update to Form DPT-3 filing', 'New circular providing relief to small taxpayers.', 19, 'MCA', 'F.No.808/93/2025-ITA', NULL, NULL),
  ('22', 'SEBI', '2026-02-18', 'Vivad se Vishwas scheme 2.0', 'The deadline for filing has been extended to 31st December 2026.', 14, 'CBDT', 'F.No.276/35/2026-ITA', NULL, NULL),
  ('23', 'FEMA', '2026-05-15', 'New TDS provisions under Sec 194Q', 'Supreme Court ruling on applicability of provisions.', 3, 'RBI', 'F.No.145/89/2025-ITA', NULL, NULL),
  ('24', 'RBI', '2026-05-21', 'RBI circular on NPA classification', 'New circular providing relief to small taxpayers.', 6, 'SEBI', 'F.No.568/30/2025-ITA', '# Regulatory Impact Analysis Report
**Update:** RBI circular on NPA classification
**Source:** SEBI
**Type:** RBI
**Date:** 2026-06-30

## AI Analysis
## Regulatory Impact Assessment: RBI Circular on NPA Classification

### 1. **Affected Client Types**

Based on the RBI circular on NPA (Non-Performing Asset) classification, the following client segments are primarily affected:

- **Banking and Financial Institutions**: All scheduled commercial banks, regional rural banks, and cooperative banks that maintain loan portfolios
- **NBFCs (Non-Banking Financial Companies)**: Both deposit-taking and non-deposit taking NBFCs with asset financing operations
- **Corporate Clients**: Companies with significant borrowings from financial institutions, particularly those facing financial stress
- **SME Clients**: Small and medium enterprises with bank loans, especially those in sectors experiencing economic headwinds
- **Individual Borrowers**: Retail loan customers including home loan, personal loan, and vehicle loan borrowers who may benefit from revised classification norms

*Note: There appears to be an inconsistency in the provided information as the summary mentions "relief to small taxpayers" which seems misaligned with an RBI NPA circular.*

### 2. **Return Types Impacted**

The following compliance filings and returns will be affected:

- **Statutory Audit Reports**: Banks statutory audit reports requiring modified NPA recognition and provisioning disclosures
- **CRAR Returns**: Capital to Risk-weighted Assets Ratio returns filed with RBI
- **Asset Quality Returns**: Quarterly NPA returns (Form A & B) submitted to RBI
- **Financial Statements**: Balance sheet classifications and provisioning requirements under AS/Ind AS
- **Corporate Tax Returns**: Impact on allowable deductions for NPA provisions under Section 36(1)(viia)
- **GST Implications**: Potential GST reversal on bad debts written off

### 3. **Compliance Actions Needed**

The CA firm should implement the following specific actions:

**Immediate Actions:**
- Review and update NPA identification templates and checklists
- Conduct training sessions for audit teams on revised NPA norms
- Issue client advisories explaining the regulatory changes
- Update engagement letters to include revised compliance requirements

**Ongoing Actions:**
- Revise audit procedures for asset classification and provisioning
- Implement enhanced documentation requirements for NPA assessment
- Develop specialized review mechanisms for restructured accounts
- Create monitoring dashboards for tracking client NPA positions
- Establish quarterly review protocols for high-risk accounts

**Client-Specific Actions:**
- Assist banking clients in system modifications for automated NPA classification
- Guide clients on revised provisioning requirements
- Support stress testing and impact analysis
- Facilitate regulatory correspondence and clarifications

### 4. **Risk Level: HIGH**

The risk level is assessed as HIGH due to:
- Direct impact on financial statement accuracy
- Potential regulatory penalties for non-compliance
- Material effect on provisioning and profitability
- Reputational risk for incorrect NPA classification
- Possible qualification in audit reports if not properly implemented

### 5. **Timeline**

*Note: Specific effective date not provided in the source information*

Typically, RBI circulars on NPA classification follow this timeline:
- **Immediate Effect**: For prospective classification of new accounts
- **Quarter-End Implementation**: For existing portfolio reclassification
- **Transition Period**: Usually 90-180 days for system upgrades
- **Reporting Compliance**: From the next quarterly submission

**Recommendation**: The CA firm should immediately verify the actual circular date and implementation timeline from official RBI sources, as the provided information contains inconsistencies that need clarification.

---
Generated by Pucho AI Studio - CA Practice OS', 'impact_report_24_2026-06-30.md'),
  ('25', 'FEMA', '2026-02-22', 'SEBI disclosure requirements for listed entities', 'Amendment to rules notified vide notification dated last week.', 11, 'CBDT', 'F.No.512/46/2026-ITA', NULL, NULL),
  ('26', 'Customs', '2026-01-18', 'Updated safe harbour rules', 'Threshold reduced from 500 Cr to 100 Cr for mandatory applicability.', 14, 'MCA', 'F.No.917/83/2025-ITA', NULL, NULL),
  ('27', 'GST', '2026-01-18', 'RBI circular on NPA classification', 'Important compliance update affecting all registered entities.', 6, 'RBI', 'F.No.930/10/2026-ITA', NULL, NULL),
  ('28', 'FEMA', '2026-01-30', 'SEBI disclosure requirements for listed entities', 'The deadline for filing has been extended to 31st December 2026.', 8, 'CBDT', 'F.No.257/64/2025-ITA', NULL, NULL),
  ('29', 'RBI', '2026-02-10', 'Changes in GST e-invoicing threshold', 'Supreme Court ruling on applicability of provisions.', 16, 'SEBI', 'F.No.998/86/2025-ITA', NULL, NULL),
  ('30', 'RBI', '2026-06-07', 'Extension of GSTR-9/9C deadline', 'New circular providing relief to small taxpayers.', 5, 'CBDT', 'F.No.701/73/2026-ITA', NULL, NULL),
  ('31', 'RBI', '2026-06-09', 'Customs duty rate revision', 'New circular providing relief to small taxpayers.', 13, 'RBI', 'F.No.591/39/2026-ITA', NULL, NULL),
  ('32', 'FEMA', '2026-03-18', 'ROC filing fee increase', 'Mandatory compliance requirement effective from next quarter.', 17, 'MCA', 'F.No.436/91/2026-ITA', NULL, NULL),
  ('33', 'Direct Tax', '2026-02-15', 'RBI circular on NPA classification', 'The deadline for filing has been extended to 31st December 2026.', 8, 'SEBI', 'F.No.503/21/2026-ITA', NULL, NULL),
  ('34', 'RBI', '2026-06-12', 'Penalty waiver scheme announced', 'Mandatory compliance requirement effective from next quarter.', 10, 'SEBI', 'F.No.248/82/2025-ITA', NULL, NULL),
  ('35', 'RBI', '2026-06-12', 'New PF withdrawal rules', 'Clarifications issued by CBDT regarding new provisions.', 13, 'CBDT', 'F.No.962/28/2025-ITA', NULL, NULL),
  ('36', 'Labour Law', '2026-03-11', 'New TDS provisions under Sec 194Q', 'Mandatory compliance requirement effective from next quarter.', 20, 'SEBI', 'F.No.227/87/2026-ITA', NULL, NULL),
  ('37', 'MCA', '2026-01-10', 'SEBI disclosure requirements for listed entities', 'Threshold reduced from 500 Cr to 100 Cr for mandatory applicability.', 2, 'MCA', 'F.No.270/28/2026-ITA', NULL, NULL),
  ('38', 'MCA', '2026-05-08', 'New TDS provisions under Sec 194Q', 'Important compliance update affecting all registered entities.', 4, 'SEBI', 'F.No.498/40/2026-ITA', NULL, NULL),
  ('39', 'Labour Law', '2026-03-12', 'Customs duty rate revision', 'Threshold reduced from 500 Cr to 100 Cr for mandatory applicability.', 9, 'RBI', 'F.No.864/75/2026-ITA', NULL, NULL),
  ('40', 'Labour Law', '2026-06-05', 'SEBI disclosure requirements for listed entities', 'Supreme Court ruling on applicability of provisions.', 6, 'CBDT', 'F.No.575/18/2025-ITA', NULL, NULL),
  ('41', 'FEMA', '2026-02-05', 'Vivad se Vishwas scheme 2.0', 'Amendment to rules notified vide notification dated last week.', 16, 'Notification', 'F.No.716/38/2026-ITA', NULL, NULL),
  ('42', 'Direct Tax', '2026-04-26', 'New MSME payment rules', 'Threshold reduced from 500 Cr to 100 Cr for mandatory applicability.', 10, 'Notification', 'F.No.196/39/2025-ITA', NULL, NULL),
  ('43', 'MCA', '2026-05-05', 'Mandatory dematerialisation of securities', 'Clarifications issued by CBDT regarding new provisions.', 14, 'MCA', 'F.No.944/74/2026-ITA', NULL, NULL),
  ('44', 'Customs', '2026-03-17', 'ESOP taxation guidelines updated', 'Supreme Court ruling on applicability of provisions.', 19, 'MCA', 'F.No.720/20/2026-ITA', NULL, NULL),
  ('45', 'GST', '2026-03-23', 'New MSME payment rules', 'The deadline for filing has been extended to 31st December 2026.', 5, 'MCA', 'F.No.734/50/2025-ITA', NULL, NULL),
  ('46', 'Customs', '2026-01-15', 'Customs duty rate revision', 'Clarifications issued by CBDT regarding new provisions.', 6, 'MCA', 'F.No.717/48/2025-ITA', NULL, NULL),
  ('47', 'MCA', '2026-03-20', 'Extension of GSTR-9/9C deadline', 'New circular providing relief to small taxpayers.', 14, 'RBI', 'F.No.455/71/2026-ITA', NULL, NULL),
  ('48', 'Customs', '2026-05-19', 'Update to Form DPT-3 filing', 'Amendment to rules notified vide notification dated last week.', 18, 'SEBI', 'F.No.285/80/2026-ITA', NULL, NULL),
  ('49', 'MCA', '2026-02-06', 'CBDT clarification on Sec 80G deductions', 'Amendment to rules notified vide notification dated last week.', 10, 'SEBI', 'F.No.619/27/2025-ITA', NULL, NULL),
  ('50', 'Customs', '2026-04-02', 'FEMA amendment for foreign investments', 'Supreme Court ruling on applicability of provisions.', 6, 'MCA', 'F.No.422/96/2026-ITA', NULL, NULL);