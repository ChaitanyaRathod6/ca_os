CREATE TABLE IF NOT EXISTS public.document_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id text NOT NULL,
    action text NOT NULL,
    timestamp timestamptz NOT NULL,
    channel text NOT NULL,
    message text,
    response text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);
INSERT INTO public.document_log (
    document_id,
    action,
    timestamp,
    channel,
    message,
    response
) VALUES
('d1','Document Received','2026-06-30T20:36:06.342Z','Dashboard','Document marked as received and processed successfully.','Success'),
('d2','Document Received','2026-07-02T09:31:06.027Z','Dashboard','Document marked as received and processed successfully.','Success'),
('d3','whatsapp_chase','2026-07-01T21:20:07.729Z','WhatsApp','Hi Rashmi, hope you''re doing well! Just a gentle reminder that we''re still awaiting the Bank Statement for Q1 FY26-27 to proceed with your filing. Would appreciate if you could share it at your earliest convenience - please let me know if you need any assistance.',''),
('d4','Document Received','2026-06-27T11:24:15.152Z','Dashboard','Document marked as received and processed successfully.','Success'),
('d5','Document Received','2026-06-27T11:25:29.876Z','Dashboard','Document marked as received and processed successfully.','Success'),
('d6','whatsapp_chase','2026-06-30T20:32:19.217Z','WhatsApp','Hi Vivek, hope you''re doing well! Just a gentle reminder that we''re still awaiting the Salary Register for May 2026 from your end. Would really appreciate if you could share it at your earliest convenience so we can proceed with the work. Thanks!',''),
('d7','escalated_to_partner','2026-06-22T12:30:00Z','Phone','Gentle reminder to share documents','ok will share'),
('d8','escalated_to_partner','2026-06-13T11:30:00Z','Phone','Follow-up on pending documents','no response'),
('d9','Document Received','2026-06-30T20:32:13.039Z','Dashboard','Document marked as received and processed successfully.','Success'),
('d10','whatsapp_sent','2026-06-16T10:30:00Z','WhatsApp','Follow-up on pending documents','will send by evening'),
('d11','whatsapp_failed','2026-06-13T09:30:00Z','WhatsApp','Documents still awaited','will send by evening'),
('d12','call_made','2026-06-19T11:30:00Z','Phone','Documents still awaited',''),
('d13','email_sent','2026-07-02T09:45:00Z','Email','Reminder to upload pending documents','will upload today'),
('d14','whatsapp_failed','2026-06-19T08:30:00Z','WhatsApp','Gentle reminder to share documents','will send by evening'),
('d15','reminder','2026-06-22T02:30:00Z','Phone','Friendly nudge to upload files',''),
('d16','whatsapp_sent','2026-06-14T03:30:00Z','WhatsApp','Documents still awaited','checking with accountant'),
('d17','email_sent','2026-06-23T03:30:00Z','Email','Friendly nudge to upload files','on it'),
('d18','call_made','2026-06-07T10:30:00Z','Phone','Follow-up on pending documents',''),
('d19','call_made','2026-06-17T12:30:00Z','Phone','Follow-up on pending documents',''),
('d20','email_sent','2026-06-18T08:30:00Z','Email','Documents still awaited','ok will share');