import { useState } from 'react';
import { Table, Modal, Input, Tag } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { StatusBadge } from '../components/StatusBadge';
import { Bell, Search, Send, Sparkles } from 'lucide-react';
import useAppStore from '../store/appStore';
import { triggerNoticeDraft, triggerNoticeDispatch, triggerSaveDraft } from '../utils/api';
import { toast } from 'sonner';

const ACT_MAP = {
  'Sec 61': 'GST', 'Sec 73': 'GST', 'Sec 74': 'GST', 'Sec 122': 'GST', 'Sec 70': 'GST',
  'Sec 143(1)': 'IT', 'Sec 143(2)': 'IT', 'Sec 144': 'IT', 'Sec 156': 'IT',
  'Sec 271(1)(c)': 'IT', 'Sec 271F': 'IT', 'Sec 139(9)': 'IT', 'Sec 132': 'IT',
  'Sec 200A': 'TDS',
};

const DEPT_MAP = {
  GST: { dept: ['GOVERNMENT OF INDIA', 'GOODS & SERVICES TAX'], officer: 'Proper Officer / Superintendent', jurisdiction: 'CGST Commissionerate' },
  IT:  { dept: ['GOVERNMENT OF INDIA', 'MINISTRY OF FINANCE', 'INCOME TAX DEPARTMENT'], officer: 'Assessing Officer', jurisdiction: 'Ward [Jurisdiction]' },
  TDS: { dept: ['GOVERNMENT OF INDIA', 'MINISTRY OF FINANCE', 'INCOME TAX DEPARTMENT'], officer: 'TDS Officer / Assessing Officer', jurisdiction: 'TDS Circle' },
};

const SUBJECT_LINES = {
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

const PDF_INTRO = {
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

function getSignatory() {
  try {
    const stored = localStorage.getItem('firmSignatory');
    if (stored) return JSON.parse(stored);
  } catch { /* ignore */ }
  return { name: 'CA', designation: 'Partner', firm: 'CA Practice' };
}

const EMPTY_DRAFT_MESSAGES = new Set([
  'Draft generated successfully. Review and edit before sending.',
]);

function extractDraftText(payload) {
  const seen = new Set();
  const preferredKeys = ['draft_text', 'draftText', 'draft', 'approved_text', 'response', 'content', 'text'];

  function visit(value) {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed && !EMPTY_DRAFT_MESSAGES.has(trimmed) ? trimmed : '';
    }
    if (!value || typeof value !== 'object' || seen.has(value)) return '';
    seen.add(value);

    for (const key of preferredKeys) {
      const found = visit(value[key]);
      if (found) return found;
    }
    for (const nested of Object.values(value)) {
      const found = visit(nested);
      if (found) return found;
    }
    return '';
  }

  return visit(payload);
}

const isOverdue = (notice) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(notice.dueDate) < today;
};

export default function NoticesPage() {
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [clientEmail, setClientEmail] = useState('');
  const notices = useAppStore((s) => s.notices);
  const noticeResponseLog = useAppStore((s) => s.noticeResponseLog);
  const addNoticeResponseLog = useAppStore((s) => s.addNoticeResponseLog);
  const addAuditLog = useAppStore((s) => s.addAuditLog);
  const firmSettings = useAppStore((s) => s.firmSettings);
  const loading = useAppStore((s) => s.loading);
  const [searchText, setSearchText] = useState('');

  const filteredNotices = (notices || []).filter(n =>
    (n.client ?? '').toLowerCase().includes(searchText.toLowerCase()) ||
    (n.section ?? '').toLowerCase().includes(searchText.toLowerCase())
  );

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
    </div>
  );

  const getSetting = (key) => firmSettings.find((s) => s.key === key)?.value || '';

  const handleOpenNotice = (record) => {
    setSelectedNotice(record);
    setClientEmail('');
    const saved = localStorage.getItem(`notice_draft_${record.id}`);
    setDraft(saved || '');
    setIsModalOpen(true);
  };

  const handleGenerateDraft = async () => {
    if (!selectedNotice) return;
    setGenerating(true);
    try {
      const result = await triggerNoticeDraft(selectedNotice.id, getSetting('authority_name'));
      console.log('[Notices] Raw result:', result?.name || 'no name', result);
      const draftText = extractDraftText(result?.data || result);
      if (!draftText) throw new Error('Workflow completed but returned no draft text.');
      console.log('[Notices] Extracted Draft text:', draftText.slice(0, 80));
      setDraft(draftText);
      localStorage.setItem(`notice_draft_${selectedNotice.id}`, draftText);
      toast.success('AI draft generated');
    } catch (e) {
      toast.error(e.message || 'Failed to generate draft');
      setDraft('');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedNotice || !draft) return;
    setSaving(true);
    const response_date = new Date().toISOString().slice(0, 10);
    try {
      await triggerSaveDraft({
        notice_id: selectedNotice.id,
        draft_text: draft,
        response_date,
        approved_by: '',
        dispatched_to: clientEmail,
        dispatch_method: 'Email',
      });
      localStorage.setItem(`notice_draft_${selectedNotice.id}`, draft);
      addNoticeResponseLog({
        notice_id: selectedNotice.id,
        draft_text: draft.slice(0, 100) + (draft.length > 100 ? '...' : ''),
        response_date,
        approved_by: '',
        dispatch_method: 'Email',
        dispatched_to: clientEmail,
      });
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'draft_saved',
        entity_type: 'notice',
        entity_name: selectedNotice.client,
        entity_id: selectedNotice.id,
        user: getSignatory().name,
      });
      toast.success('Draft saved successfully');
    } catch (e) {
      toast.error(e.message || 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  const handleSendDraft = async () => {
    if (!selectedNotice || !draft) return;
    setSending(true);
    try {
      await triggerNoticeDispatch({
        notice_id: selectedNotice.id,
        draft_text: draft,
        approved_by: getSignatory().name,
        dispatched_to: clientEmail,
        dispatch_method: 'Email',
        client_email: clientEmail,
        authority_name: getSetting('authority_name'),
      });
      addNoticeResponseLog({
        notice_id: selectedNotice.id,
        draft_text: draft.slice(0, 100) + (draft.length > 100 ? '...' : ''),
        response_date: new Date().toISOString().slice(0, 10),
        approved_by: getSignatory().name,
        dispatch_method: 'Email',
        dispatched_to: clientEmail,
      });
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'sent_dispatched',
        entity_type: 'notice',
        entity_name: selectedNotice.client,
        entity_id: selectedNotice.id,
        user: getSignatory().name,
      });
      toast.success('Notice response dispatched');
      setIsModalOpen(false);
    } catch (e) {
      toast.error(e.message || 'Failed to dispatch response');
    } finally {
      setSending(false);
    }
  };

  const columns = [
    { title: 'Client', dataIndex: 'client', key: 'client' },
    { title: 'Type', dataIndex: 'type', key: 'type' },
    { title: 'Section', dataIndex: 'section', key: 'section' },
    { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
    {
      title: 'Status',
      key: 'status',
      render: (_, record) => <StatusBadge status={record.status} overdue={isOverdue(record)} />
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <a className="text-brand-500 font-medium hover:underline" onClick={(e) => { e.stopPropagation(); handleOpenNotice(record); }}>
          Review
        </a>
      )
    }
  ];

  const act = selectedNotice ? (ACT_MAP[selectedNotice.section] || 'IT') : null;
  const department = act ? DEPT_MAP[act] : DEPT_MAP.IT;
  const subjectLine = selectedNotice ? (SUBJECT_LINES[selectedNotice.type] || 'Notice under') : null;
  const pdfIntro = selectedNotice ? (PDF_INTRO[selectedNotice.type] || 'This is to inform you that') : null;
  const firmName = getSetting('firm_name') || 'CA Practice';
  const signatory = getSignatory();

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      <div className="flex justify-between items-center">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <Input
            placeholder="Search by client or section..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9 rounded-full h-10 border-surface-border hover:border-brand-200 focus:border-brand-300"
          />
        </div>
      </div>

      <PuchoCard className="p-0 overflow-hidden">
        <Table
          columns={columns}
          dataSource={filteredNotices}
          rowKey="id"
          pagination={false}
          onRow={(record) => ({
            onClick: () => handleOpenNotice(record),
            className: 'cursor-pointer hover:bg-surface-secondary transition-colors'
          })}
        />
      </PuchoCard>

      {noticeResponseLog.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Response History</h3>
            <p className="text-text-secondary text-xs mt-1">Recently dispatched notice responses</p>
          </div>
          <Table
            dataSource={noticeResponseLog.slice(0, 8)}
            columns={[
              { title: 'Notice', dataIndex: 'notice_id', key: 'notice_id' },
              { title: 'Date', dataIndex: 'response_date', key: 'response_date' },
              { title: 'Approved By', dataIndex: 'approved_by', key: 'approved_by' },
              { title: 'Method', dataIndex: 'dispatch_method', key: 'dispatch_method', render: (v) => <Tag>{v}</Tag> },
              { title: 'Draft', dataIndex: 'draft_text', key: 'draft_text', ellipsis: true },
            ]}
            pagination={false}
            rowKey={(record, index) => `${record.notice_id}-${record._row || index}`}
            size="small"
          />
        </PuchoCard>
      )}

      <Modal
        title={<div className="flex items-center gap-2"><Bell className="w-5 h-5 text-brand-500"/> Notice Review</div>}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        width={900}
        footer={[
          <PuchoButton key="save" variant="secondary" onClick={handleSaveDraft} loading={saving} disabled={!draft}>Save Draft</PuchoButton>,
          <PuchoButton key="send" icon={Send} onClick={handleSendDraft} loading={sending} disabled={!draft || !clientEmail}>Approve & Send</PuchoButton>
        ]}
      >
        {selectedNotice && department && (
          <div className="grid grid-cols-2 gap-6 mt-4">
            <div className="bg-surface-secondary rounded-lg border border-surface-border h-[500px] overflow-hidden flex flex-col">
              <div className="bg-gray-200 px-3 py-2 border-b border-gray-300 flex justify-between items-center text-xs text-text-secondary font-mono">
                <span>{selectedNotice.client}_Notice_Draft.pdf</span>
                <span>Page 1/2</span>
              </div>
              <div className="flex-1 p-6 overflow-y-auto bg-surface font-serif text-sm leading-relaxed text-text-primary shadow-inner">
                <div className="text-center font-bold mb-4">
                  {department.dept.map((line, i) => (
                    <span key={i}>{line}<br/></span>
                  ))}
                </div>
                <div className="flex justify-between mb-4 text-xs">
                  <div>Notice u/s {selectedNotice.section}</div>
                  <div>Date: 01/06/2026</div>
                </div>
                <p>To,</p>
                <p className="font-bold mb-4">{selectedNotice.client}</p>
                <p className="mb-2"><strong>Sub:</strong> {subjectLine} {selectedNotice.section}</p>
                <p className="mb-4">{pdfIntro}. {selectedNotice.details}</p>
                <p className="mb-4">You are hereby required to submit your response with supporting documentary evidence on or before <strong>{selectedNotice.dueDate}</strong>.</p>
                <div className="mt-8 text-right">
                  <p>{signatory.name}</p>
                  <p className="text-xs">{signatory.designation}, {signatory.firm}</p>
                  <p className="text-xs text-text-tertiary mt-1">{firmName}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col h-[500px]">
              <div className="mb-4 bg-brand-50 p-4 rounded-xl border border-brand-200">
                <h4 className="font-semibold text-brand-700 mb-2">AI Extracted Summary</h4>
                <div className="text-sm space-y-1 text-brand-700">
                  <p><span className="font-medium text-brand-800">Client:</span> {selectedNotice.client}</p>
                  <p><span className="font-medium text-brand-800">Section:</span> {selectedNotice.section}</p>
                  <p><span className="font-medium text-brand-800">Due Date:</span>
                    {isOverdue(selectedNotice)
                      ? <span className="font-bold text-red-600 ml-1">{selectedNotice.dueDate} (OVERDUE)</span>
                      : <span className="font-medium text-brand-700 ml-1">{selectedNotice.dueDate}</span>
                    }
                  </p>
                  <p><span className="font-medium text-brand-800">Issue:</span> {selectedNotice.details}</p>
                  <p><span className="font-medium text-brand-800">Authority:</span> {department.officer || firmName}</p>
                </div>
              </div>
              <div className="flex-1 flex flex-col">
                <h4 className="font-semibold text-text-primary mb-2 flex justify-between items-center">
                  <span>AI Generated Draft Reply</span>
                  <span className="text-xs font-normal text-brand-500 bg-brand-50 px-2 py-0.5 rounded-full">Auto-Drafted</span>
                </h4>
                {!draft ? (
                  <div className="flex-1 flex items-center justify-center">
                    <PuchoButton icon={Sparkles} onClick={handleGenerateDraft} loading={generating}>
                      Generate AI Draft
                    </PuchoButton>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col gap-3">
                    <Input.TextArea
                      className="flex-1 resize-none font-sans text-sm"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                    <div>
                      <label className="text-xs font-medium text-text-secondary">Client Email</label>
                      <Input
                        placeholder="client@example.com"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
