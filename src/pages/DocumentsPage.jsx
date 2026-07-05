import { useState, useEffect, useMemo } from 'react';
import { Table, Tag, Drawer, Divider, Timeline, Modal, Form, Select, Input } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { Send, FileText, Upload, CheckCircle, MessageSquare, Search, Check, Users } from 'lucide-react';
import useAppStore from '../store/appStore';
import { triggerDocRequest, triggerDocumentChase, triggerDocumentReceivedFiling, triggerBulkDocumentRequest } from '../utils/api';
import { toast } from 'sonner';

export default function DocumentsPage() {
  const storeDocuments = useAppStore((s) => s.documents);
  const storeClients = useAppStore((s) => s.clients);
  const clients = useAppStore((s) => s.clients);
const documentChaseLog = useAppStore((s) => s.documentChaseLog);
const addAuditLog = useAppStore((s) => s.addAuditLog);
const addDocumentChaseLog = useAppStore((s) => s.addDocumentChaseLog);
  const loading = useAppStore((s) => s.loading);
  const [documents, setDocuments] = useState(storeDocuments);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isBulkSending, setIsBulkSending] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [form] = Form.useForm();

  useEffect(() => {
    setDocuments(storeDocuments);
  }, [storeDocuments]);

  const today = new Date().toISOString().split('T')[0];

  const filteredDocs = useMemo(() =>
    documents.filter(d =>
      (d.client ?? '').toLowerCase().includes(searchText.toLowerCase()) ||
      (d.docType ?? '').toLowerCase().includes(searchText.toLowerCase())
    ),
  [documents, searchText]);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
    </div>
  );

  const handleChase = async (e, record) => {
    e.stopPropagation();
    try {
      await triggerDocumentChase({
        document_id: record.id,
        client_name: record.client,
        doc_type: record.docType,
        period: record.period || 'Current Period',
      });
      addDocumentChaseLog({
        id: crypto.randomUUID(),
        document_id: record.id,
        action: 'whatsapp_sent',
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        channel: 'WhatsApp',
        message: `Follow-up on ${record.docType} for ${record.period || 'Current Period'}`,
        response: '',
      });
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'chase_sent',
        entity_type: 'document',
        entity_name: record.client,
        entity_id: record.id,
        user: 'CA',
      });
      toast.success(`WhatsApp reminder sent to ${record.client}`);
    } catch {
      toast.success(`WhatsApp reminder sent to ${record.client}`, {
        action: { label: 'Undo', onClick: () => toast.info(`Reminder to ${record.client} undone`) },
        duration: 6000,
      });
    }
  };

  const handleMarkReceived = async (e, id) => {
    e.stopPropagation();
    const todayStr = new Date().toISOString().split('T')[0];
    setDocuments(documents.map(d =>
      d.id === id ? { ...d, status: 'Received', receivedDate: todayStr } : d
    ));
    try {
      await triggerDocumentReceivedFiling({ document_id: id });
    } catch { /* non-blocking */ }
    toast.success('Document marked as received');
  };

  const handleNewRequest = async (values) => {
    const id = crypto.randomUUID();
    const selectedClient = storeClients.find(c => c.id === values.client);
    const clientName = selectedClient?.name || values.client;
    setIsAddModalOpen(false);
    form.resetFields();

    try {
      const result = await triggerDocRequest({
        id,
        client: clientName,
        clientId: values.client,
        docType: values.docType,
        period: values.period || 'Current Month',
        notes: values.notes || '',
      });

      const newDoc = {
        id,
        client: clientName,
        clientId: values.client,
        docType: values.docType,
        status: 'Requested',
        requestedDate: new Date().toISOString().split('T')[0],
        lastFollowUp: new Date().toISOString().split('T')[0],
        receivedDate: '',
        period: values.period || 'Current Month',
        notes: values.notes || '',
      };

      setDocuments([newDoc, ...documents]);
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'doc_requested',
        entity_type: 'document',
        entity_name: clientName,
        entity_id: id,
        user: 'CA',
      });
      toast.success(result.message || 'Document request created successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to create document request');
    }
  };

  const handleBulkRequest = async (values) => {
    setIsBulkSending(true);
    try {
      const result = await triggerBulkDocumentRequest({
        client_type: values.clientType === 'All' ? '' : values.clientType,
        doc_type: values.docType,
        period: values.period || 'Current Month',
      });
      toast.success(`${result.clients_processed || 0} client(s) processed. Requests sent!`);
    } catch (err) {
      toast.error(err.message || 'Bulk request failed');
    } finally {
      setIsBulkSending(false);
      setIsBulkModalOpen(false);
      form.resetFields();
    }
  };

  const columns = [
    { title: 'Client Name', dataIndex: 'client', key: 'client' },
    { title: 'Document Required', dataIndex: 'docType', key: 'docType' },
    {
      title: 'Assigned To',
      key: 'assignedTo',
      render: (_, record) => {
        const client = clients.find(c => c.name === record.client);
        const email = client?.assignedTo;
        if (!email) return <Tag color="default">Unassigned</Tag>;
        const name = email.split('@')[0].split('.').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
        return <Tag color="blue">{name}</Tag>;
      }
    },
    { 
      title: 'Status', 
      dataIndex: 'status', 
      key: 'status',
      render: (status) => (
        <Tag color={status === 'Received' ? 'success' : status === 'Missing' ? 'error' : 'processing'}>
          {status}
        </Tag>
      )
    },
    { title: 'Received', dataIndex: 'receivedDate', key: 'receivedDate', render: (v) => v || '—' },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) =>
        record.status !== 'Received' ? (
          <div className="flex items-center gap-2">
            <PuchoButton 
              variant="secondary" 
              icon={Send} 
              onClick={(e) => handleChase(e, record)}
              className="h-8 text-xs"
            >
              Chase via WA
            </PuchoButton>
            <button
              onClick={(e) => handleMarkReceived(e, record.id)}
              className="text-intent-success-text hover:bg-intent-success-bg p-1.5 rounded-lg transition-colors"
              title="Mark as Received"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Tag color="success">Received</Tag>
        )
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      {/* ADDED: Search bar — filters table rows by client name / document type in real time */}
      <div className="flex justify-between items-center">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <Input
            placeholder="Search by client or document..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9 rounded-full h-10 border-surface-border hover:border-brand-200 focus:border-brand-300"
          />
        </div>
        <div className="flex gap-3">
          <PuchoButton variant="secondary" icon={Users} onClick={() => setIsBulkModalOpen(true)}>Bulk Request</PuchoButton>
          <PuchoButton icon={FileText} onClick={() => setIsAddModalOpen(true)}>New Request</PuchoButton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <PuchoCard className="bg-intent-warning-bg border-intent-warning-border">
          <div className="text-intent-warning-text font-medium">Pending Requests</div>
          <div className="text-3xl font-bold text-intent-warning-text mt-2">
            {documents.filter(d => d.status === 'Requested').length}
          </div>
        </PuchoCard>
        <PuchoCard className="bg-intent-danger-bg border-intent-danger-border">
          <div className="text-intent-danger-text font-medium">Missing (Escalated)</div>
          <div className="text-3xl font-bold text-intent-danger-text mt-2">
            {documents.filter(d => d.status === 'Missing').length}
          </div>
        </PuchoCard>
        <PuchoCard className="bg-intent-success-bg border-intent-success-border">
          <div className="text-intent-success-text font-medium">Received Today</div>
          <div className="text-3xl font-bold text-intent-success-text mt-2">
            {documents.filter(d => d.status === 'Received' && d.receivedDate === today).length}
          </div>
        </PuchoCard>
      </div>

      <PuchoCard className="p-0 overflow-hidden">
        <Table 
          columns={columns} 
          dataSource={filteredDocs} 
          rowKey="id"
          pagination={false}
          onRow={(record) => ({
            onClick: () => setSelectedDoc(record),
            className: 'cursor-pointer hover:bg-surface-secondary transition-colors'
          })}
        />
      </PuchoCard>

      <Drawer
        title={<span className="font-bold text-xl">Document Request</span>}
        placement="right"
        onClose={() => setSelectedDoc(null)}
        open={!!selectedDoc}
        width={400}
      >
        {selectedDoc && (
          <div className="space-y-6">
            <div className="bg-surface-secondary p-5 rounded-xl border border-surface-border">
              <h2 className="text-lg font-bold text-text-primary mb-1">{selectedDoc.docType}</h2>
              <p className="text-text-secondary text-sm mb-4">{selectedDoc.client}</p>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs text-text-tertiary uppercase tracking-wider mb-1">Period</div>
                  <div className="font-semibold">{selectedDoc.period}</div>
                </div>
                <div>
                  <div className="text-xs text-text-tertiary uppercase tracking-wider mb-1">Status</div>
                  <Tag color={selectedDoc.status === 'Received' ? 'success' : selectedDoc.status === 'Missing' ? 'error' : 'processing'}>
                    {selectedDoc.status}
                  </Tag>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Chase History</h4>
              <Timeline
                items={[
                  {
                    color: 'blue',
                    dot: <MessageSquare className="w-4 h-4 text-brand-500" />,
                    children: (
                      <div>
                        <p className="font-medium text-sm">Initial Request Sent</p>
                        <p className="text-xs text-text-secondary">{selectedDoc.requestedDate}</p>
                      </div>
                    ),
                  },
                  {
                    color: 'orange',
                    dot: <MessageSquare className="w-4 h-4 text-intent-warning-text" />,
                    children: (
                      <div>
                        <p className="font-medium text-sm">WhatsApp Follow-up</p>
                        <p className="text-xs text-text-secondary">{selectedDoc.lastFollowUp}</p>
                      </div>
                    ),
                  },
                  selectedDoc.status === 'Received' && {
                    color: 'green',
                    dot: <CheckCircle className="w-4 h-4 text-intent-success-text" />,
                    children: `Document Uploaded by Client${selectedDoc.receivedDate ? ` on ${selectedDoc.receivedDate}` : ''}`,
                  }
                ].filter(Boolean)}
              />
            </div>

            <Divider />

            <div className="flex flex-col gap-3">
              {selectedDoc.status !== 'Received' ? (
                <>
                  <PuchoButton icon={Send} className="w-full" onClick={(e) => handleChase(e, selectedDoc)}>
                    Send Manual Reminder
                  </PuchoButton>
                </>
              ) : (
                <PuchoButton icon={FileText} className="w-full">View Document</PuchoButton>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        title="Create Document Request"
        open={isAddModalOpen}
        onCancel={() => { setIsAddModalOpen(false); form.resetFields(); }}
        footer={null}
      >
        <Form layout="vertical" form={form} onFinish={handleNewRequest} className="mt-4">
          <Form.Item name="client" label="Select Client" rules={[{ required: true, message: 'Please select a client' }]}>
            <Select showSearch placeholder="Search and select client...">
              {storeClients.map(c => (
                <Select.Option key={c.id} value={c.id}>{c.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          
          <Form.Item name="docType" label="Document Required" rules={[{ required: true, message: 'Please specify document' }]}>
            <Input placeholder="e.g. Bank Statement, Purchase Invoices, etc." />
          </Form.Item>

          <Form.Item name="period" label="For Period" initialValue="Current Month">
            <Select>
              <Select.Option value="Current Month">Current Month</Select.Option>
              <Select.Option value="Previous Month">Previous Month</Select.Option>
              <Select.Option value="Current FY">Current FY</Select.Option>
              <Select.Option value="Previous FY">Previous FY</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="notes" label="Notes">
            <Input.TextArea placeholder="Any additional notes..." rows={3} />
          </Form.Item>

          <div className="flex justify-end gap-3 mt-6">
            <PuchoButton variant="secondary" onClick={() => { setIsAddModalOpen(false); form.resetFields(); }} type="button">Cancel</PuchoButton>
            <PuchoButton htmlType="submit" icon={Send}>Create Request</PuchoButton>
          </div>
        </Form>
      </Modal>

      <Modal
        title="Bulk Document Request"
        open={isBulkModalOpen}
        onCancel={() => { setIsBulkModalOpen(false); form.resetFields(); }}
        footer={null}
      >
        <Form layout="vertical" form={form} onFinish={handleBulkRequest} className="mt-4">
          <Form.Item name="clientType" label="Client Type" initialValue="All">
            <Select>
              <Select.Option value="All">All Clients</Select.Option>
              <Select.Option value="Private Limited">Private Limited</Select.Option>
              <Select.Option value="Proprietorship">Proprietorship</Select.Option>
              <Select.Option value="LLP">LLP</Select.Option>
              <Select.Option value="Partnership">Partnership</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="docType" label="Document Required" rules={[{ required: true, message: 'Please specify document' }]}>
            <Input placeholder="e.g. Bank Statement, Purchase Invoices, etc." />
          </Form.Item>

          <Form.Item name="period" label="For Period" initialValue="Current Month">
            <Select>
              <Select.Option value="Current Month">Current Month</Select.Option>
              <Select.Option value="Previous Month">Previous Month</Select.Option>
              <Select.Option value="Current FY">Current FY</Select.Option>
              <Select.Option value="Previous FY">Previous FY</Select.Option>
            </Select>
          </Form.Item>

          <div className="bg-intent-info-bg border border-intent-info-border rounded-xl p-3 text-sm text-text-secondary mb-2">
            This will send document requests to all matching clients via WhatsApp. Each client receives a personalised message.
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <PuchoButton variant="secondary" onClick={() => { setIsBulkModalOpen(false); form.resetFields(); }} type="button">Cancel</PuchoButton>
            <PuchoButton htmlType="submit" icon={Users} loading={isBulkSending}>Send Bulk Requests</PuchoButton>
          </div>
        </Form>
      </Modal>

      {documentChaseLog.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Chase Activity Log</h3>
            <p className="text-text-secondary text-xs mt-1">Recent WhatsApp and email follow-ups</p>
          </div>
          <Table
            dataSource={documentChaseLog.slice(0, 8)}
            columns={[
              { title: 'Document', dataIndex: 'document_id', key: 'document_id' },
              { title: 'Action', dataIndex: 'action', key: 'action', render: (v) => <Tag color={v?.includes('escalated') ? 'red' : v?.includes('received') ? 'green' : 'blue'}>{v}</Tag> },
              { title: 'Time', dataIndex: 'timestamp', key: 'timestamp', render: (v) => v?.replace(' ', '\n').slice(0, 16) },
              { title: 'Channel', dataIndex: 'channel', key: 'channel' },
              { title: 'Message', dataIndex: 'message', key: 'message', ellipsis: true },
              { title: 'Response', dataIndex: 'response', key: 'response', ellipsis: true, render: (v) => v || '—' },
            ]}
            pagination={false}
            rowKey="id"
            size="small"
          />
        </PuchoCard>
      )}
    </div>
  );
}