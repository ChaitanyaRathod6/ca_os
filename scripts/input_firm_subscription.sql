-- Auto-generated from Google Sheet export (firm_subscription)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.firm_subscription (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    month text NOT NULL,
    credits_used integer NOT NULL,
    credits_total integer NOT NULL,
    billed_amount numeric(10,2) NOT NULL,
    status text NOT NULL,
    invoice_no text,
    plan text NOT NULL,
    rate_per_credit numeric(10,2),
    payment_date date,
    payment_mode text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

INSERT INTO public.firm_subscription
(month, credits_used, credits_total, billed_amount, status, invoice_no, plan, rate_per_credit, payment_date, payment_mode)
VALUES
('2026-Jan',162,1000,4710,'Paid','CA-2026-001','Professional',10,'2026-05-21','UPI'),
('2026-Feb',348,1000,2227,'Paid','CA-2026-002','Professional',10,'2026-03-10','NEFT'),
('2026-Mar',272,1000,3050,'Paid','CA-2026-003','Professional',10,'2026-01-08','UPI'),
('2026-Apr',341,1000,3137,'Paid','CA-2026-004','Professional',10,'2026-05-18','NEFT'),
('2026-May',359,1000,2581,'Paid','CA-2026-005','Professional',10,'2026-03-12','RTGS'),
('2026-Jun',299,1000,1810,'Paid','CA-2026-006','Professional',10,'2026-03-18','RTGS'),
('2026-Jul',115,1000,1209,'Pending',NULL,'Professional',10,NULL,'RTGS'),
('2026-Aug',316,1000,2225,'Pending',NULL,'Professional',10,NULL,'NEFT'),
('2026-Sep',371,1000,2451,'Pending',NULL,'Professional',10,NULL,'NEFT'),
('2026-Oct',388,1000,4345,'Pending',NULL,'Professional',10,NULL,'Cheque'),
('2026-Nov',234,1000,2524,'Pending',NULL,'Professional',10,NULL,'RTGS'),
('2026-Dec',371,1000,1211,'Pending',NULL,'Professional',10,NULL,'NEFT');