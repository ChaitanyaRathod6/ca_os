import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Tag, Divider, Modal, Form, Input, Select } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { StatusBadge } from '../components/StatusBadge';
import useAppStore from '../store/appStore';
import { getStatus } from '../utils/compliance';
import { formatIndianCurrency } from '../utils/format';
import { triggerClientProfileUpdate } from '../utils/api';
import { toast } from 'sonner';
import { ArrowLeft, Mail, MapPin, Phone, Search, FileSpreadsheet, BarChart, Pencil } from 'lucide-react';

export default function ClientProfilePage() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const clients = useAppStore((s) => s.clients);
  const notices = useAppStore((s) => s.notices);
  const complianceItems = useAppStore((s) => s.complianceItems);
  const documents = useAppStore((s) => s.documents);
  const invoices = useAppStore((s) => s.invoices);
  const misReports = useAppStore((s) => s.misReports);
  const gstReconRuns = useAppStore((s) => s.gstReconRuns);
  const billingLedger = useAppStore((s) => s.billingLedger);

  const client = clients.find(c => c.id === clientId);

  if (!client) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <p className="text-text-muted text-lg mb-4">Client not found</p>
        <PuchoButton variant="secondary" onClick={() => navigate('/clients')}>Back to Clients</PuchoButton>
      </div>
    );
  }

  const clientNotices = notices.filter(n => n.client === client.name);
  const clientCompliance = complianceItems.filter(c => c.client === client.name);
  const clientDocs = documents.filter(d => d.client === client.name);
  const clientInvoices = invoices.filter(i => i.client === client.name);
  const clientMis = misReports.filter(m => m.client === client.name);
  const clientReconRuns = gstReconRuns.filter(r => r.client === client.name);
  const clientBilling = billingLedger.filter(b => b.client_id === client.id);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm] = Form.useForm();

  const handleEditProfile = async (values) => {
    setSaving(true);
    const hasChanges = Object.entries(values).some(([key, value]) => {
      if (value === undefined || value === '') return false;
      if (key === 'services') return JSON.stringify(value) !== JSON.stringify(client.services);
      return value !== client[key];
    });
    if (!hasChanges) {
      toast.info('No changes detected');
      setSaving(false);
      setIsEditModalOpen(false);
      return;
    }
    let pan = client.pan;
    if (values.gstin && values.gstin !== client.gstin) {
      pan = values.gstin.substring(2, 12);
    }
    const payload = {
      id: client.id,
      client_id: client.id,
      name: values.name ?? client.name,
      gstin: values.gstin ?? client.gstin,
      pan,
      email: values.email ?? client.email,
      ownerPhone: values.ownerPhone ?? client.ownerPhone,
      services: values.services ?? client.services,
      address: values.address ?? client.address,
      turnover: values.turnover ?? client.turnover,
      tallyStatus: values.tallyStatus ?? client.tallyStatus,
      nextDeadline: client.nextDeadline ?? null,
      openNotices: Number(client.openNotices) || 0,
      row: client._row ?? null,
      createdAt: client.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await triggerClientProfileUpdate(payload);
      toast.success('Client profile updated — workflow triggered');
    } catch (e) {
      toast.error(`Workflow failed: ${e.message}`);
    } finally {
      setSaving(false);
      setIsEditModalOpen(false);
    }
  };

  const openEditModal = () => {
    editForm.setFieldsValue({
      name: client.name,
      gstin: client.gstin,
      email: client.email,
      ownerPhone: client.ownerPhone,
      address: client.address,
      turnover: client.turnover,
      services: client.services,
      tallyStatus: client.tallyStatus,
    });
    setIsEditModalOpen(true);
  };

  const noticeColumns = [
    { title: 'Type', dataIndex: 'type', key: 'type' },
    { title: 'Section', dataIndex: 'section', key: 'section' },
    { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s) => <Tag color={s === 'new' ? 'blue' : s === 'in_review' ? 'orange' : 'purple'}>{s?.replace(/_/g, ' ')}</Tag> },
  ];

  const complianceColumns = [
    { title: 'Return', dataIndex: 'returnType', key: 'returnType' },
    { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
    { title: 'Status', key: 'status', render: (_, r) => <StatusBadge status={getStatus(r)} /> },
    { title: 'Owner', dataIndex: 'owner', key: 'owner' },
  ];

  const docColumns = [
    { title: 'Doc Type', dataIndex: 'docType', key: 'docType' },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s) => <Tag color={s === 'Received' ? 'green' : s === 'Requested' ? 'blue' : 'red'}>{s}</Tag> },
    { title: 'Requested', dataIndex: 'requestedDate', key: 'requestedDate' },
    { title: 'Last Follow-Up', dataIndex: 'lastFollowUp', key: 'lastFollowUp' },
  ];

  const invoiceColumns = [
    { title: 'Vendor', dataIndex: 'vendor', key: 'vendor' },
    { title: 'Date', dataIndex: 'date', key: 'date' },
    { title: 'Amount', key: 'amount', render: (_, r) => formatIndianCurrency(Number(r.amount)) },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s) => <Tag color={s === 'approved' ? 'green' : s === 'rejected' ? 'red' : 'blue'}>{s?.toUpperCase()}</Tag> },
  ];

  const misColumns = [
    { title: 'Period', dataIndex: 'period', key: 'period' },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s) => <Tag color={s === 'sent' ? 'green' : 'orange'}>{s}</Tag> },
    { title: 'Generated', dataIndex: 'generatedDate', key: 'generatedDate' },
  ];

  const reconColumns = [
    { title: 'Period', dataIndex: 'period', key: 'period' },
    { title: 'Run Date', dataIndex: 'run_date', key: 'run_date' },
    { title: 'Matched', dataIndex: 'matched_count', key: 'matched_count' },
    { title: 'ITC at Risk', key: 'itc_at_risk', render: (_, r) => <span className="text-intent-danger-text font-semibold">{formatIndianCurrency(r.itc_at_risk)}</span> },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (v) => <Tag color={v === 'completed' ? 'green' : 'orange'}>{v}</Tag> },
  ];

  const billingColumns = [
    { title: 'Month', dataIndex: 'month', key: 'month' },
    { title: 'Invoice No', dataIndex: 'invoice_no', key: 'invoice_no' },
    { title: 'Total', key: 'total', render: (_, r) => formatIndianCurrency(r.total) },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s) => <Tag color={s === 'paid' ? 'green' : s === 'overdue' ? 'red' : s === 'sent' ? 'blue' : 'default'}>{s}</Tag> },
  ];

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/clients')} className="p-2 rounded-lg hover:bg-surface-secondary transition-colors">
          <ArrowLeft className="w-5 h-5 text-text-secondary" />
        </button>
        <div>
          <div className="text-2xl font-bold text-text-primary">{client.name}</div>
          <p className="text-sm text-text-secondary">{client.gstin} &middot; {client.pan}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <PuchoCard className="text-center">
          <p className="text-2xl font-bold text-brand-500">{client.turnover}</p>
          <p className="text-xs text-text-tertiary mt-1">Est. Turnover</p>
        </PuchoCard>
        <PuchoCard className="text-center">
          <p className="text-2xl font-bold text-intent-danger-text">{clientNotices.length}</p>
          <p className="text-xs text-text-tertiary mt-1">Open Notices</p>
        </PuchoCard>
        <PuchoCard className="text-center">
          <p className="text-2xl font-bold text-intent-warning-text">{clientCompliance.filter(c => getStatus(c) !== 'filed').length}</p>
          <p className="text-xs text-text-tertiary mt-1">Pending Returns</p>
        </PuchoCard>
        <PuchoCard className="text-center">
          <p className="text-2xl font-bold text-text-primary">{clientDocs.length}</p>
          <p className="text-xs text-text-tertiary mt-1">Documents</p>
        </PuchoCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PuchoCard>
          <h3 className="font-semibold text-lg mb-3">Contact Information</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-text-muted mt-0.5" />
              <div>
                <p className="font-medium text-sm">+91 {client.ownerPhone}</p>
                <p className="text-xs text-text-secondary">Primary Contact</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-text-muted mt-0.5" />
              <div>
                <p className="font-medium text-sm">{client.email}</p>
                <p className="text-xs text-text-secondary">Email</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-text-muted mt-0.5" />
              <div>
                <p className="font-medium text-sm">{client.address}</p>
                <p className="text-xs text-text-secondary">Registered Address</p>
              </div>
            </div>
          </div>
          <Divider className="my-4" />
          <div className="flex gap-2 flex-wrap">
            {client.services.map(s => (
              <Tag color="purple" key={`profile-svc-${client.id}-${s}`}>{s?.toUpperCase() ?? ''}</Tag>
            ))}
            <Tag color={client.tallyStatus === 'connected' ? 'green' : 'red'}>{client.tallyStatus === 'connected' ? 'Tally Connected' : 'Tally Disconnected'}</Tag>
          </div>
        </PuchoCard>

        <PuchoCard>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-lg">Quick Actions</h3>
          </div>
          <div className="flex flex-col gap-3">
            <PuchoButton icon={Pencil} variant="primary" className="w-full" onClick={openEditModal}>Edit Client Profile</PuchoButton>
            <PuchoButton icon={Search} className="w-full" onClick={() => navigate('/gst-recon')}>Run GST Reconciliation</PuchoButton>
            <PuchoButton icon={BarChart} variant="secondary" className="w-full" onClick={() => navigate('/mis')}>View MIS Reports</PuchoButton>
            <PuchoButton icon={FileSpreadsheet} variant="secondary" className="w-full" onClick={() => navigate('/invoices')}>View Invoices</PuchoButton>
          </div>
        </PuchoCard>
      </div>

      {clientNotices.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Notices ({clientNotices.length})</h3>
          </div>
          <Table dataSource={clientNotices} columns={noticeColumns} pagination={false} rowKey="id" size="small" className="px-5 pb-5 mt-4" />
        </PuchoCard>
      )}

      {clientCompliance.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Compliance ({clientCompliance.length})</h3>
          </div>
          <Table dataSource={clientCompliance} columns={complianceColumns} pagination={false} rowKey="id" size="small" className="px-5 pb-5 mt-4" />
        </PuchoCard>
      )}

      {clientReconRuns.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">GST Recon Runs ({clientReconRuns.length})</h3>
          </div>
          <Table dataSource={clientReconRuns} columns={reconColumns} pagination={false} rowKey="id" size="small" className="px-5 pb-5 mt-4" />
        </PuchoCard>
      )}

      {clientInvoices.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Invoices ({clientInvoices.length})</h3>
          </div>
          <Table dataSource={clientInvoices} columns={invoiceColumns} pagination={false} rowKey="id" size="small" className="px-5 pb-5 mt-4" />
        </PuchoCard>
      )}

      {clientMis.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">MIS Reports ({clientMis.length})</h3>
          </div>
          <Table dataSource={clientMis} columns={misColumns} pagination={false} rowKey="id" size="small" className="px-5 pb-5 mt-4" />
        </PuchoCard>
      )}

      {clientDocs.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Documents ({clientDocs.length})</h3>
          </div>
          <Table dataSource={clientDocs} columns={docColumns} pagination={false} rowKey="id" size="small" className="px-5 pb-5 mt-4" />
        </PuchoCard>
      )}

      {clientBilling.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Billing Ledger ({clientBilling.length})</h3>
          </div>
          <Table dataSource={clientBilling} columns={billingColumns} pagination={false} rowKey="id" size="small" className="px-5 pb-5 mt-4" />
        </PuchoCard>
      )}

      <Modal
        title="Edit Client Profile"
        open={isEditModalOpen}
        onCancel={() => { setIsEditModalOpen(false); editForm.resetFields(); }}
        footer={null}
      >
        <Form layout="vertical" form={editForm} onFinish={handleEditProfile} className="mt-4">
          <Form.Item name="name" label="Client/Company Name" rules={[{ required: true, message: 'Please enter client name' }]}>
            <Input placeholder="e.g. Acme Corp" />
          </Form.Item>
          <Form.Item name="gstin" label="GSTIN" rules={[{ required: true, message: 'Please enter GSTIN' }]}>
            <Input placeholder="e.g. 27AABCT1234F1Z5" />
          </Form.Item>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="email" label="Email Address">
              <Input placeholder="contact@company.com" />
            </Form.Item>
            <Form.Item name="ownerPhone" label="Phone Number">
              <Input placeholder="9876543210" />
            </Form.Item>
          </div>
          <Form.Item name="services" label="Subscribed Services">
            <Select mode="multiple" placeholder="Select services">
              <Select.Option value="gst">GST Returns</Select.Option>
              <Select.Option value="itr">Income Tax</Select.Option>
              <Select.Option value="audit">Statutory Audit</Select.Option>
              <Select.Option value="roc">ROC Filings</Select.Option>
              <Select.Option value="tds">TDS Returns</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="address" label="Registered Address">
            <Input.TextArea rows={2} placeholder="Registered office address" />
          </Form.Item>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="turnover" label="Annual Turnover">
              <Input placeholder="e.g. ₹ 5 Cr" />
            </Form.Item>
            <Form.Item name="tallyStatus" label="Tally Connection">
              <Select placeholder="Select status">
                <Select.Option value="connected">Connected</Select.Option>
                <Select.Option value="disconnected">Disconnected</Select.Option>
              </Select>
            </Form.Item>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <PuchoButton variant="secondary" onClick={() => { setIsEditModalOpen(false); editForm.resetFields(); }} type="button">Cancel</PuchoButton>
            <PuchoButton htmlType="submit" loading={saving}>Save Changes</PuchoButton>
          </div>
        </Form>
      </Modal>
    </div>
  );
}