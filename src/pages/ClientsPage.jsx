import { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Tag, Input, Drawer, Divider, Modal, Form, Select } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { Plus, Search, Upload, Mail, Phone, MapPin, Briefcase } from 'lucide-react';
import useAppStore from '../store/appStore';
import { triggerClientOnboarding } from '../utils/api';
import { parseCsv } from '../services/sheets';
import { createClient as createClientInDb, getSupabaseClient } from '../utils/supabase';
import { toast } from 'sonner';

export default function ClientsPage() {
  const storeClients = useAppStore((s) => s.clients);
  const notices = useAppStore((s) => s.notices);
  const staff = useAppStore((s) => s.staff);
  const assignStaffToClient = useAppStore((s) => s.assignStaffToClient);
  const addAuditLog = useAppStore((s) => s.addAuditLog);
  const loading = useAppStore((s) => s.loading);
  const [searchText, setSearchText] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [form] = Form.useForm();
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const columns = [
    { title: 'Client Name', dataIndex: 'name', key: 'name', sorter: (a, b) => (a.name || '').localeCompare(b.name || '') },
    { title: 'GSTIN', dataIndex: 'gstin', key: 'gstin' },
    { title: 'PAN', dataIndex: 'pan', key: 'pan' },
    { 
      title: 'Services', 
      dataIndex: 'services', 
      key: 'services',
      render: (services, record) => (
        <div className="flex gap-1 flex-wrap">
          {(Array.isArray(services) ? services : []).map(s => <Tag color="purple" key={`svc-${record.id}-${s}`}>{String(s || '').toUpperCase()}</Tag>)}
        </div>
      )
    },
    { 
      title: 'Tally Connection', 
      dataIndex: 'tallyStatus', 
      key: 'tallyStatus',
      render: (status) => (
        <Tag color={status === 'connected' ? 'success' : 'default'}>
          {status === 'connected' ? 'Connected' : 'Disconnected'}
        </Tag>
      )
    },
    { title: 'Next Deadline', dataIndex: 'nextDeadline', key: 'nextDeadline' },
    { title: 'Open Notices', key: 'openNotices', render: (_, record) => notices.filter(n => n.client === record.name).length },
    { 
      title: 'Assigned Staff', 
      dataIndex: 'assignedTo', 
      key: 'assignedTo',
      render: (email) => {
        if (!email) return <Tag color="default">Unassigned</Tag>;
        const name = email.split('@')[0].split('.').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
        return <Tag color="blue">{name}</Tag>;
      }
    },
  ];

  const filteredData = useMemo(() =>
    storeClients.filter(c => 
      (c.name || '').toLowerCase().includes(searchText.toLowerCase()) || 
      (c.gstin || '').toLowerCase().includes(searchText.toLowerCase())
    ),
  [storeClients, searchText]);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
    </div>
  );

  const handleAddClient = async (values) => {
    setSaving(true);

    try {
      // Get the current user's ID for owner_id (required NOT NULL field on clients table)
      const supabase = getSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated — please log in again.');

      // Build the snake_case row for Supabase (mirrors DUAL_WRITE_MAP in the Edge Function)
      const clientId = crypto.randomUUID();
      const dbRow = {
        id: clientId,
        owner_id: user.user_metadata?.firm_owner_id || user.id,
        firm_name: values.name,
        gstin: values.gstin,
        pan: values.gstin.substring(2, 12),
        email: values.email || '',
        phone: values.phone || '',
        contact_name: values.name,
        address: values.address || '',
        services: values.services || [],
        status: 'active',
        turnover_display: values.turnover ? `₹ ${values.turnover} Cr` : null,
        turnover_cr: values.turnover ? parseFloat(String(values.turnover).replace(/[^0-9.]/g, '')) : null,
      };
      // STEP 1: Primary write — insert directly into Supabase (guaranteed, no workflow dependency)
      const { data: insertedRow, error: dbError } = await createClientInDb(dbRow);
      if (dbError) {
        throw new Error(`Database error: ${dbError.message}`);
      }

      // STEP 2: Update local store with the confirmed DB row (camelCase for UI)
      const localClient = {
        id: insertedRow?.id || clientId,
        name: insertedRow?.firm_name || values.name,
        gstin: insertedRow?.gstin || values.gstin,
        pan: insertedRow?.pan || values.gstin.substring(2, 12),
        email: insertedRow?.email || values.email || '',
        ownerPhone: insertedRow?.phone || values.phone || '',
        contactName: insertedRow?.contact_name || values.name,
        services: insertedRow?.services || values.services || [],
        address: insertedRow?.address || values.address || '',
        turnover: values.turnover || '',
        tallyStatus: 'disconnected',
        status: 'active',
        nextDeadline: '',
        openNotices: 0,
        createdAt: insertedRow?.created_at || new Date().toISOString(),
        updatedAt: insertedRow?.updated_at || new Date().toISOString(),
      };
      useAppStore.setState(s => ({ clients: [localClient, ...s.clients] }));
      toast.success('Client added successfully!');

      // STEP 3: Record audit log locally (fire and forget — no proxy call)
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'client_added',
        entity_type: 'client',
        entity_name: values.name,
        user: 'CA',
      });

      // STEP 4: Non-blocking background sync — trigger n8n workflow for Google Sheets
      // This is a secondary effect; failure here does NOT roll back the DB insert
      triggerClientOnboarding({
        id: insertedRow?.id || clientId,
        name: values.name,
        gstin: values.gstin,
        pan: values.gstin.substring(2, 12),
        email: values.email || '',
        ownerPhone: values.phone || '',
        services: values.services || [],
        address: values.address || '',
        turnover: values.turnover || '',
        tallyStatus: values.tallyStatus || 'disconnected',
      }).catch((e) => {
        // Log silently — the client is already saved in Supabase
        console.warn('[ClientsPage] Background Google Sheets sync failed (non-critical):', e.message);
      });

    } catch (e) {
      toast.error(`Failed to add client: ${e.message}`);
    } finally {
      setSaving(false);
      setIsAddModalOpen(false);
      form.resetFields();
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const text = evt.target.result;
        const rows = parseCsv(text);
        if (rows.length === 0) {
          toast.error('CSV file is empty or has no data rows');
          setImporting(false);
          return;
        }
        let imported = 0;
        let skipped = 0;
        for (const row of rows) {
          const name = (row.name || row['Client Name'] || row['client_name'] || '').trim();
          const gstin = (row.gstin || row['GSTIN'] || row['gstin'] || '').trim().toUpperCase();
          if (!name || !gstin || gstin.length !== 15) {
            skipped++;
            continue;
          }
          const rawServices = (row.services || row['Services'] || row['services'] || '');
          let services = [];
          if (typeof rawServices === 'string') {
            try { const p = JSON.parse(rawServices); if (Array.isArray(p)) services = p; else throw 0; } catch { services = rawServices.split(/[;,]/).map(s => s.trim().toLowerCase()).filter(Boolean); }
          } else if (Array.isArray(rawServices)) {
            services = rawServices;
          }
          const newClient = {
            id: Math.random().toString(36).substr(2, 9),
            name,
            gstin,
            pan: gstin.substring(2, 12),
            email: (row.email || row['Email'] || row['email'] || '').trim(),
            ownerPhone: (row.phone || row['Phone'] || row['phone'] || row['ownerPhone'] || '').trim(),
            services,
            address: (row.address || row['Address'] || row['address'] || '').trim(),
            turnover: (row.turnover || row['Turnover'] || row['turnover'] || '').trim(),
            tallyStatus: (row.tallyStatus || row['Tally Status'] || row['tally_status'] || 'disconnected').trim().toLowerCase(),
            nextDeadline: '',
            openNotices: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          try {
            await triggerClientOnboarding(newClient);
            imported++;
          } catch {
            skipped++;
          }
        }
        if (imported > 0) {
          useAppStore.getState().refresh();
          toast.success(`${imported} client${imported !== 1 ? 's' : ''} imported${skipped > 0 ? `, ${skipped} skipped` : ''}`);
        } else {
          toast.error(`No clients imported. ${skipped} row${skipped !== 1 ? 's' : ''} skipped due to invalid data.`);
        }
      } catch (err) {
        toast.error(`Failed to parse CSV: ${err.message}`);
      } finally {
        setImporting(false);
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      <div className="flex justify-between items-center">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <Input 
            placeholder="Search clients by name or GSTIN..." 
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9 rounded-full h-10 border-surface-border hover:border-brand-200 focus:border-brand-300"
          />
        </div>
        <div className="flex gap-3">
          <PuchoButton variant="secondary" icon={Upload} onClick={handleImportClick} loading={importing}>Import CSV</PuchoButton>
          <PuchoButton icon={Plus} onClick={() => setIsAddModalOpen(true)}>Add Client</PuchoButton>
        </div>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelected}
        accept=".csv"
        style={{ display: 'none' }}
      />

      <PuchoCard className="p-0 overflow-hidden">
        <Table 
          columns={columns} 
          dataSource={filteredData} 
          rowKey="id"
          pagination={{ pageSize: 10 }}
          scroll={{ x: 'max-content' }}
          onRow={(record) => ({
            onClick: () => navigate(`/clients/${record.id}`),
            className: 'cursor-pointer hover:bg-surface-secondary transition-colors'
          })}
        />
      </PuchoCard>

      <Drawer
        title={<span className="font-bold text-xl">{selectedClient?.name}</span>}
        placement="right"
        onClose={() => setSelectedClient(null)}
        open={!!selectedClient}
        size={450}
      >
        {selectedClient && (
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">Key Identifiers</h4>
              <div className="bg-surface-secondary p-4 rounded-xl space-y-3">
                <div className="flex justify-between">
                  <span className="text-text-secondary">GSTIN</span>
                  <span className="font-mono font-medium">{selectedClient.gstin}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">PAN</span>
                  <span className="font-mono font-medium">{selectedClient.pan}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Est. Turnover</span>
                  <span className="font-medium text-intent-success-text">₹ {String(selectedClient.turnover || '').replace('₹ ', '')}</span>
                </div>
              </div>
            </div>

            <Divider />

            <div>
              <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">Contact Details</h4>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-text-muted mt-0.5" />
                  <div>
                    <div className="font-medium">+91 {selectedClient.ownerPhone}</div>
                    <div className="text-xs text-text-secondary">Primary Contact (WhatsApp)</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-text-muted mt-0.5" />
                  <div>
                    <div className="font-medium">{selectedClient.email}</div>
                    <div className="text-xs text-text-secondary">Billing Email</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-text-muted mt-0.5" />
                  <div>
                    <div className="font-medium text-sm">{selectedClient.address}</div>
                    <div className="text-xs text-text-secondary">Registered Address</div>
                  </div>
                </div>
              </div>
            </div>

            <Divider />

            <div>
              <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">Services Subscribed</h4>
              <div className="flex gap-2 flex-wrap mb-4">
                {selectedClient.services.map(s => (
                  <div key={`drawer-svc-${selectedClient.id}-${s}`} className="px-3 py-1.5 bg-brand-50 text-brand-700 rounded-lg text-sm font-medium flex items-center gap-2">
                    <Briefcase className="w-4 h-4" />
                    {s?.toUpperCase() ?? ''}
                  </div>
                ))}
              </div>
              
              <div className="mt-6 flex flex-col gap-2">

            <Divider />

            <div>
              <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">Assigned Staff</h4>
              <Select
                placeholder="Assign staff member"
                value={selectedClient.assignedTo || undefined}
                onChange={(value) => assignStaffToClient(selectedClient.id, value)}
                allowClear
                className="w-full"
                options={staff.map(s => ({ label: s.email, value: s.email }))}
              />
            </div>

                <PuchoButton className="w-full" onClick={() => navigate('/gst-recon')}>Run GST Reconciliation</PuchoButton>
                <PuchoButton variant="secondary" className="w-full" onClick={() => navigate('/mis')}>View MIS Reports</PuchoButton>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        title="Add New Client"
        open={isAddModalOpen}
        onCancel={() => { setIsAddModalOpen(false); form.resetFields(); }}
        footer={null}
      >
        <Form layout="vertical" form={form} onFinish={handleAddClient} className="mt-4">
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
            <Form.Item name="phone" label="Phone Number">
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
            <PuchoButton variant="secondary" onClick={() => { setIsAddModalOpen(false); form.resetFields(); }} type="button">Cancel</PuchoButton>
            <PuchoButton htmlType="submit" loading={saving}>Save Client</PuchoButton>
          </div>
        </Form>
      </Modal>
    </div>
  );
}