# CA Practice OS — Pucho Workflow Implementation Plan

## Phase Overview

| Phase | Weeks | Workflows | Focus |
|---|---|---|---|
| **Phase 1: Foundation** | Week 1-2 | WF-10, WF-20, WF-25 | Compliance + Documents + Notices (core ops) |
| **Phase 2: Communications** | Week 3-4 | WF-21, WF-26, WF-27, WF-28, WF-47 | Escalation + Notice replies + WhatsApp router |
| **Phase 3: GST & Invoices** | Week 5-6 | WF-16, WF-30, WF-31, WF-17, WF-18 | Recon pipeline + OCR + Tally push |
| **Phase 4: Dash & Reports** | Week 7-8 | WF-1, WF-2, WF-35, WF-36, WF-39, WF-40 | Dashboard + MIS + Regulatory |
| **Phase 5: Scheduling & Sync** | Week 9-10 | WF-5, WF-11, WF-12, WF-13, WF-14, WF-37 | Import + Calendar + Reporting |
| **Phase 6: Firm Ops** | Week 11-12 | WF-42, WF-43, WF-44, WF-45, WF-49, WF-50 | Settings + Billing + Backup + Health |
| **Phase 7: Polish** | Week 13-14 | WF-3, WF-4, WF-6, WF-7, WF-8, WF-9, WF-15, WF-19, WF-22, WF-23, WF-24, WF-29, WF-32, WF-33, WF-34, WF-38, WF-41, WF-46, WF-48 | All remaining P2 + polish workflows |

## Connection Requirements

After importing each workflow JSON into Pucho AI Studio, connect these:

| Tool | Connection Type | Purpose |
|---|---|---|
| Google Sheets | OAuth2 | All read/write operations (11 sheets) |
| Gmail | OAuth2 | Email intake (WF-25), email dispatch (WF-27, WF-36, WF-44) |
| WhatsApp Business | API Key / Phone ID | All WhatsApp messaging |
| Tally | Tally Setu / API | GST recon data, MIS report data, invoice push |
| Google Drive | OAuth2 | File storage, document uploads |
| Google Calendar | OAuth2 | Compliance calendar sync |
| LLM (Pucho AI) | Built-in | All AI text generation |
| OCR (Pucho AI) | Built-in | Invoice extraction, notice PDF parsing |

## Key Google Sheets Reference

| Sheet | GID | Used By |
|---|---|---|
| clients | 501268765 | WF-5,6,7,8,9,10,20,21,25,35,37,40,47 |
| complianceItems | 397389916 | WF-10,11,12,13,14,15 |
| notices | 664138993 | WF-25,26,27,28,29 |
| documents | 1432980608 | WF-20,21,22,23,24 |
| misReports | 1136148940 | WF-35,36,37,38 |
| invoices | 97546527 | WF-30,31,32,33,34 |
| regulatoryUpdates | 672189500 | WF-39,40,41 |
| firmSettings | 1952093758 | WF-42,43 |
| firmBilling | 110651398 | WF-2,16,31,44,45 |
| gstReconRuns | 834894622 | WF-3,16,17,18,19 |
| serviceSubscriptions | 1913334534 | WF-8,44 |

## Additional Sheets to Create

| Sheet | Columns | Used By |
|---|---|---|
| gstReconDetails | run_id, vendor_name, vendor_gstin, invoice_no, invoice_date, taxable_value, tax_amount, books_amount, books_tax, match_status, difference, action_taken | WF-16,17,18 |
| documentChaseLog | document_id, action, timestamp, channel, message, response | WF-21,22 |
| noticeResponseLog | notice_id, response_date, draft_text, approved_by, dispatched_to, dispatch_method | WF-27 |
| billingLedger | client_id, month, invoice_no, amount, tax, total, status, sent_date, paid_date | WF-44 |
| staffPerformance | staff_name, week, filed_count, pending_count, overdue_count, notices_responded, score | WF-46 |
| systemHealth | timestamp, sheet_connections, tally_status, whatsapp_status, gmail_status, all_ok | WF-50 |
| auditLog | timestamp, workflow_id, action, entity_type, entity_id, old_value, new_value, user | WF-6,12,27 |

## Workflow Generation Status — ALL 50 COMPLETE

| Priority | Generated | Count |
|---|---|---|
| P0 Must-Have | p0-must-have/ | 23 |
| P1 Important | p1-important/ | 17 |
| P2 Nice-to-Have | p2-nice-to-have/ | 10 |
| **Total** | | **50** |

All 50 JSON files validated (parse without errors).

## Complete Workflow Inventory

### P0 — Must Have (23 workflows)
| WF | Name | Trigger | Module |
|---|---|---|---|
| WF-1 | Dashboard Daily Summary | Schedule 7AM | Dashboard |
| WF-2 | Firm Billing Status Monitor | Schedule Mon 9AM | Dashboard |
| WF-10 | Daily Compliance Overdue Reminder | Schedule 8AM | Compliance |
| WF-16 | Trigger GST Reconciliation Run | Webhook | GST Recon |
| WF-17 | Match GSTR-2B with Books | Webhook | GST Recon |
| WF-18 | Generate Recon Mismatch Report | Webhook | GST Recon |
| WF-20 | Document Request & WhatsApp | Webhook | Documents |
| WF-21 | Document Chase Escalation | Schedule 10AM | Documents |
| WF-25 | New Notice Intake from Gmail | Gmail trigger | Notices |
| WF-26 | Notice AI Draft Response | Webhook | Notices |
| WF-27 | Notice Response Approval & Dispatch | Webhook | Notices |
| WF-28 | Notice Status Update & Tracking | Schedule 9AM | Notices |
| WF-30 | Invoice OCR & Data Extraction | Webhook | Invoices |
| WF-31 | Invoice Push to Tally | Webhook | Invoices |
| WF-35 | Monthly MIS Report Generation | Schedule 1st 7AM | MIS Reports |
| WF-36 | MIS Report Email Distribution | Webhook | MIS Reports |
| WF-39 | Regulatory Change Detection | Schedule 7AM | Regulatory |
| WF-40 | Regulatory Client Broadcast | Webhook | Regulatory |
| WF-42 | Firm Settings Sync | Webhook | Settings |
| WF-43 | User Role & Permission Update | Webhook | Settings |
| WF-44 | Billing Ledger Sync & Invoice | Schedule 1st 8AM | Settings |
| WF-47 | WhatsApp Communication Router | Webhook | Cross-cutting |
| WF-50 | System Health Monitor | Schedule 6hr | Cross-cutting |

### P1 — Important (18 workflows)
| WF | Name | Trigger | Module |
|---|---|---|---|
| WF-3 | Quick Stats Refresh | Schedule 30min | Dashboard |
| WF-4 | Weekly Dashboard Email | Schedule Mon 8AM | Dashboard |
| WF-5 | New Client Onboarding | Webhook | Clients |
| WF-11 | Weekly Compliance Summary Email | Schedule Mon 8AM | Compliance |
| WF-12 | Compliance Calendar Sync to GCal | Schedule 6AM | Compliance |
| WF-13 | Monthly Compliance Report | Schedule 1st 9AM | Compliance |
| WF-14 | Quarter-End Compliance Rush | Schedule 10AM | Compliance |
| WF-19 | Auto-Follow Up on Recon Mismatches | Schedule 3d | GST Recon |
| WF-22 | Document Status Update Sync | Schedule 4hr | Documents |
| WF-29 | Notice Due Date Escalation | Schedule 9AM | Notices |
| WF-32 | Invoice Payment Status Tracking | Schedule Mon 9AM | Invoices |
| WF-33 | Invoice Generation from Template | Webhook | Invoices |
| WF-37 | Weekly Performance Metrics Sync | Schedule Fri 6PM | MIS Reports |
| WF-38 | Custom Report Builder | Webhook | MIS Reports |
| WF-45 | Staff Assignment Rebalancing | Schedule Mon 9AM | Settings |
| WF-46 | Staff Performance Dashboard | Schedule Fri 6PM | Cross-cutting |
| WF-49 | Automated Data Backup | Schedule Sun 2AM | Cross-cutting |

### P2 — Nice to Have (10 workflows)
| WF | Name | Trigger | Module |
|---|---|---|---|
| WF-6 | Client Profile Update Sync | Webhook | Clients |
| WF-7 | Service Expiry Alert | Schedule 8AM | Clients |
| WF-8 | Subscription Renewal | Webhook | Clients |
| WF-9 | Client Portal Status Check | Schedule 7AM | Clients |
| WF-15 | Compliance Status Change Notify | Sheets trigger | Compliance |
| WF-23 | Bulk Document Request | Webhook | Documents |
| WF-24 | Document Received Confirmation | Webhook | Documents |
| WF-34 | Bulk Invoice Processing | Webhook | Invoices |
| WF-41 | Regulatory Impact Analysis | Webhook | Regulatory |
| WF-48 | Client Health Score | Schedule 1st 9AM | Cross-cutting |

## Batch 1 (Week 1-2) — Core Operations ✅

1. **WF-10**: Daily Compliance Overdue Detection & Reminder
2. **WF-20**: Document Request & WhatsApp Notification
3. **WF-25**: New Notice Intake from Gmail