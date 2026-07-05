import { useState, useEffect, useRef, useCallback } from 'react';
import { Spin, Table, Tag, Progress, Modal, Input } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import useAppStore from '../store/appStore';
import { triggerFirmSettingsSync, triggerUserRoleUpdate, triggerWhatsappMessage, triggerSubscriptionRenewal } from '../utils/api';
import { toast } from 'sonner';
import { formatIndianCurrency } from '../utils/format';
import { CreditCard, TrendingUp, PlusCircle, RotateCw, Send } from 'lucide-react';
import usePagination from '../hooks/usePagination';
import { useAuth } from '../context/AuthContext';
import { uploadFile, updateFirmSettings } from '../utils/supabase';

function getSignatory() {
  try {
    const stored = localStorage.getItem('firmSignatory');
    if (stored) return JSON.parse(stored);
  } catch { /* ignore */ }
  return { name: 'CA', designation: 'Partner', firm: 'CA Practice', partnerPhone: '', partnerEmail: '', address: '', gstin: '', firmPAN: '', bankName: '', bankAccount: '', bankIFSC: '' };
}

export default function SettingsPage() {
  const [signatory, setSignatory] = useState(getSignatory());
  const clients = useAppStore((s) => s.clients);
  const firmSettings = useAppStore((s) => s.firmSettings);
  const firmBilling = useAppStore((s) => s.firmBilling);
  const creditActions = useAppStore((s) => s.creditActions);
  const auditLog = useAppStore((s) => s.auditLog);
  const billingLedger = useAppStore((s) => s.billingLedger);
  const staffPerformance = useAppStore((s) => s.staffPerformance);
  const staff = useAppStore((s) => s.staff);
  const serviceSubscriptions = useAppStore((s) => s.serviceSubscriptions);
  const systemHealth = useAppStore((s) => s.systemHealth);
  const loading = useAppStore((s) => s.loading);

  const [saving, setSaving] = useState(false);
  const [renewingId, setRenewingId] = useState(null);
  const [testPhone, setTestPhone] = useState('');
  const [testClientName, setTestClientName] = useState('');
  const [testContext, setTestContext] = useState('');
  const [testMessageType, setTestMessageType] = useState('general');
  const [testing, setTesting] = useState(false);
  const [staffForm, setStaffForm] = useState({ email: '', role: 'staff', permissions: '' });
  const [addingStaff, setAddingStaff] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const fileInputRef = useRef(null);
  const { firmOwnerId } = useAuth();

  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [manualAction, setManualAction] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const addAuditLog = useAppStore((s) => s.addAuditLog);

  const {
    page: staffPage, totalPages: staffTotalPages, paginatedData: paginatedStaff,
    startIndex: staffStart, endIndex: staffEnd, total: staffTotal,
    goNext: staffNext, goPrev: staffPrev,
  } = usePagination(staff, 10);

  useEffect(() => {
    localStorage.setItem('firmSignatory', JSON.stringify(signatory));
  }, [signatory]);

  useEffect(() => {
    if (firmSettings.length > 0) {
      const fs = firmSettings[0];
      setSignatory(prev => ({
        ...prev,
        name: fs.authorityName || prev.name,
        firm: fs.firmName || prev.firm,
        firmPAN: fs.pan || prev.firmPAN,
        gstin: fs.gstin || prev.gstin,
        address: fs.address || prev.address,
      }));
    }
  }, [firmSettings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await triggerFirmSettingsSync({
        firmName: signatory.firm,
        partnerPhone: signatory.partnerPhone || '',
        partnerEmail: signatory.partnerEmail || '',
        address: signatory.address || '',
        gstin: signatory.gstin || '',
        firmPAN: signatory.firmPAN || '',
        bankName: signatory.bankName || '',
        bankAccount: signatory.bankAccount || '',
        bankIFSC: signatory.bankIFSC || '',
      });
      await updateFirmSettings({
        firm_name: signatory.firm,
        pan: signatory.firmPAN || '',
        gstin: signatory.gstin || '',
        address: signatory.address || '',
        authority_name: signatory.name || '',
      });
      toast.success('Firm branding saved');
    } catch (e) {
      toast.error(e.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleTestWhatsApp = async () => {
    if (!testPhone.trim()) { toast.error('Enter a recipient phone number'); return; }
    setTesting(true);
    try {
      await triggerWhatsappMessage({
        messageType: testMessageType,
        recipientPhone: testPhone.trim(),
        clientName: testClientName || 'Test Client',
        context: testContext || 'Test message',
      });
      toast.success(`WhatsApp "${testMessageType}" sent`);
    } catch (e) {
      toast.error(e.message || 'Test failed');
    } finally {
      setTesting(false);
    }
  };

  const handleRenewSubscription = async (sub) => {
    setRenewingId(sub.id);
    const client = clients.find(c => c.id === sub.clientId);
    try {
      await triggerSubscriptionRenewal({
        subscription_id: sub.id,
        renewal_period: 12,
        client_phone: client?.ownerPhone || '',
      });
      toast.success(`Subscription ${sub.id} renewed for ${sub.client}`);
    } catch (e) {
      toast.error(`Renewal failed: ${e.message}`);
    } finally {
      setRenewingId(null);
    }
  };

  const whatsappStatus = systemHealth?.[0]?.whatsapp_status || 'unknown';
  const tallyConnected = clients.filter(c => c.tallyStatus === 'connected').length;

  const handleAddStaff = async () => {
    if (!staffForm.email.trim()) { toast.error('Staff email is required'); return; }
    setAddingStaff(true);
    try {
      await triggerUserRoleUpdate({
        staffEmail: staffForm.email.trim(),
        role: staffForm.role,
        permissions: staffForm.permissions.trim(),
      });
      toast.success(`${staffForm.email.trim()} role set to ${staffForm.role}`);
      setStaffForm({ email: '', role: 'staff', permissions: '' });
    } catch (e) {
      toast.error(e.message || 'Failed to update staff');
    } finally {
      setAddingStaff(false);
    }
  };

  const handleAddAuditEntry = () => {
    if (!manualAction.trim() && !manualNotes.trim()) {
      toast.error('Enter an action or notes');
      return;
    }
    addAuditLog({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      action: manualAction.trim() || 'manual_entry',
      entity_type: 'manual',
      entity_id: '',
      entity_name: manualNotes.trim(),
      user: 'CA',
    });
    toast.success('Audit entry added');
    setManualAction('');
    setManualNotes('');
    setAuditModalOpen(false);
  };

  useEffect(() => {
    let cancelled = false;
    const loadLogo = async () => {
      try {
        const { getFirmSettings } = await import('../utils/supabase');
        const { data } = await getFirmSettings();
        if (!cancelled && data?.logo_url) setLogoPreview(data.logo_url);
      } catch { /* silently use fallback */ }
    };
    loadLogo();
    return () => { cancelled = true; };
  }, []);

  const handleLogoUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/svg+xml'];
    if (!allowed.includes(file.type)) { toast.error('Only PNG, JPEG, SVG allowed'); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error('Max 2MB file size'); return; }

    const previewUrl = URL.createObjectURL(file);
    setLogoPreview(previewUrl);
    setLogoUploading(true);
    try {
      const { signedUrl } = await uploadFile('firm-assets', firmOwnerId || 'default', file);
      if (signedUrl) {
        await updateFirmSettings({ logo_url: signedUrl });
        setLogoPreview(signedUrl);
      }
      toast.success('Logo uploaded');
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setLogoUploading(false);
      URL.revokeObjectURL(previewUrl);
      e.target.value = '';
    }
  }, [firmOwnerId]);

  const totalCredits = firmBilling.reduce((sum, b) => sum + (b.credits_total || 0), 0) || 1000;
  const usedCredits = firmBilling.reduce((sum, b) => sum + (b.credits_used || 0), 0);
  const creditPercent = totalCredits > 0 ? Math.min((usedCredits / totalCredits) * 100, 100) : 0;
  const currentMonth = firmBilling[firmBilling.length - 1] || {};
  const remainingCredits = totalCredits - usedCredits;

  if (loading) return <div className="flex justify-center items-center h-64"><Spin size="large" /></div>;

  return (
    <div className="space-y-6">

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PuchoCard>
          <h3 className="font-semibold text-lg mb-4">Firm Info</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-surface-secondary rounded-lg">
              <div>
                <div className="font-medium">Firm Name</div>
                <div className="text-xs text-text-secondary">{signatory.firm || 'CA Practice'}</div>
              </div>
            </div>
            <div className="flex justify-between items-center p-3 bg-surface-secondary rounded-lg">
              <div>
                <div className="font-medium">Firm GSTIN</div>
                <div className="text-xs text-text-secondary font-mono">{signatory.gstin || 'N/A'}</div>
              </div>
            </div>
            <div className="flex justify-between items-center p-3 bg-surface-secondary rounded-lg">
              <div>
                <div className="font-medium">Firm PAN</div>
                <div className="text-xs text-text-secondary font-mono">{signatory.firmPAN || 'N/A'}</div>
              </div>
            </div>
            <div className="flex justify-between items-center p-3 bg-surface-secondary rounded-lg">
              <div>
                <div className="font-medium">Address</div>
                <div className="text-xs text-text-secondary">{signatory.address || 'N/A'}</div>
              </div>
            </div>
          </div>
        </PuchoCard>

        <PuchoCard>
          <h3 className="font-semibold text-lg mb-4">Connections</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-surface-secondary rounded-lg">
              <div>
                <div className="font-medium">WhatsApp API</div>
                <div className={`text-xs ${whatsappStatus === 'active' ? 'text-intent-success-text' : 'text-intent-danger-text'}`}>{whatsappStatus === 'active' ? 'Connected' : whatsappStatus === 'token_expired' ? 'Token Expired' : 'Disconnected'}</div>
              </div>
              <button className="text-sm font-medium text-text-secondary hover:text-text-primary" onClick={() => { const el = document.querySelector('[placeholder="Recipient phone"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus(); }}>Test</button>
            </div>
            <div className="flex justify-between items-center p-3 bg-surface-secondary rounded-lg">
              <div>
                <div className="font-medium">Tally Setu</div>
                <div className="text-xs text-intent-success-text">Connected ({tallyConnected} clients)</div>
              </div>
              <button className="text-sm font-medium text-text-secondary hover:text-text-primary" onClick={() => toast.info('Tally integration managed via Tally Setu dashboard')}>Configure</button>
            </div>
            <div className="pt-3 border-t border-surface-border">
              <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Test WhatsApp Branches</h4>
              <div className="space-y-2">
                <select
                  value={testMessageType}
                  onChange={(e) => setTestMessageType(e.target.value)}
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                >
                  <option value="document_request">Document Request</option>
                  <option value="payment_reminder">Payment Reminder</option>
                  <option value="compliance_alert">Compliance Alert</option>
                  <option value="general">General</option>
                  <option value="other">Other</option>
                </select>
                <input
                  type="text"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                  placeholder="Recipient phone (e.g. +919876543210)"
                />
                <input
                  type="text"
                  value={testClientName}
                  onChange={(e) => setTestClientName(e.target.value)}
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                  placeholder="Client name (e.g. Rahul Sharma)"
                />
                <textarea
                  value={testContext}
                  onChange={(e) => setTestContext(e.target.value)}
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                  placeholder="Context (e.g. March GST return pending)"
                  rows={2}
                />
                <PuchoButton
                  onClick={handleTestWhatsApp}
                  loading={testing}
                  className="w-full"
                  icon={Send}
                >
                  Test WhatsApp
                </PuchoButton>
              </div>
            </div>
          </div>
        </PuchoCard>

        <PuchoCard className="lg:col-span-2">
          <h3 className="font-semibold text-lg mb-4">Firm Branding</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded bg-surface-secondary flex items-center justify-center text-text-muted overflow-hidden">
                {logoPreview ? <img src={logoPreview} alt="Firm logo" className="w-full h-full object-cover" /> : 'Logo'}
              </div>
              <div>
                <input type="file" ref={fileInputRef} onChange={handleLogoUpload} accept="image/png,image/jpeg,image/svg+xml" hidden />
                <button className="text-sm font-medium text-brand-500 disabled:opacity-50" onClick={() => fileInputRef.current?.click()} disabled={logoUploading}>{logoUploading ? 'Uploading...' : 'Upload New Logo'}</button>
                <p className="text-xs text-text-secondary mt-1">Used for MIS reports</p>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-surface-border">
              <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Letterhead / Signatory</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Signatory Name</label>
                  <input
                    type="text"
                    value={signatory.name}
                    onChange={(e) => setSignatory({ ...signatory, name: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                    placeholder="e.g. Sanjay Agarwal"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Designation</label>
                  <input
                    type="text"
                    value={signatory.designation}
                    onChange={(e) => setSignatory({ ...signatory, designation: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                    placeholder="e.g. Partner"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Firm Name</label>
                  <input
                    type="text"
                    value={signatory.firm}
                    onChange={(e) => setSignatory({ ...signatory, firm: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                    placeholder="e.g. CA Practice"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Partner Phone</label>
                  <input
                    type="text"
                    value={signatory.partnerPhone}
                    onChange={(e) => setSignatory({ ...signatory, partnerPhone: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                    placeholder="e.g. +91 9876543210"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Partner Email</label>
                  <input
                    type="email"
                    value={signatory.partnerEmail}
                    onChange={(e) => setSignatory({ ...signatory, partnerEmail: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                    placeholder="e.g. partner@capractice.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Address</label>
                  <input
                    type="text"
                    value={signatory.address}
                    onChange={(e) => setSignatory({ ...signatory, address: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                    placeholder="e.g. 12A, Business Bay, Mumbai - 400001"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={signatory.gstin}
                    onChange={(e) => setSignatory({ ...signatory, gstin: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none font-mono"
                    placeholder="e.g. 27AABCG1234Q1Z5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Firm PAN</label>
                  <input
                    type="text"
                    value={signatory.firmPAN}
                    onChange={(e) => setSignatory({ ...signatory, firmPAN: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none font-mono"
                    placeholder="e.g. ABCPG1234Q"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={signatory.bankName}
                    onChange={(e) => setSignatory({ ...signatory, bankName: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                    placeholder="e.g. HDFC Bank"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Bank Account</label>
                  <input
                    type="text"
                    value={signatory.bankAccount}
                    onChange={(e) => setSignatory({ ...signatory, bankAccount: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-500 outline-none font-mono"
                    placeholder="e.g. 12345678901234"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Bank IFSC</label>
                  <input
                    type="text"
                    value={signatory.bankIFSC}
                    onChange={(e) => setSignatory({ ...signatory, bankIFSC: e.target.value })}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none font-mono"
                    placeholder="e.g. HDFC0001234"
                  />
                </div>
              </div>
              <PuchoButton onClick={handleSave} loading={saving} className="w-full mt-2">Save Firm Branding</PuchoButton>
            </div>
          </div>
        </PuchoCard>
      </div>

      <PuchoCard className="mt-6">
<h3 className="font-semibold text-lg mb-4">Staff Management</h3>
        {staffTotal > 0 && (
          <div className="mb-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-border text-text-secondary text-xs uppercase tracking-wider">
                  <th className="text-left py-2 px-3 font-semibold">Email</th>
                  <th className="text-left py-2 px-3 font-semibold">Role</th>
                  <th className="text-left py-2 px-3 font-semibold">Permissions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedStaff.map((s, i) => (
                  <tr key={s.email || i} className="border-b border-surface-border hover:bg-surface-secondary/50">
                    <td className="py-2 px-3 text-xs font-mono">{s.email}</td>
                    <td className="py-2 px-3">
                      <Tag color={s.role === 'owner' ? 'purple' : s.role === 'manager' ? 'blue' : 'default'}>{s.role}</Tag>
                    </td>
                    <td className="py-2 px-3 text-xs text-text-secondary">{s.permissions || '\u2014'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {staffTotalPages > 1 && (
              <div className="flex items-center justify-between mt-3 text-xs text-text-secondary">
                <span>{staffStart}\u2013{staffEnd} of {staffTotal}</span>
                <div className="flex gap-2">
                  <button onClick={staffPrev} disabled={staffPage === 1} className="px-2 py-1 rounded border border-surface-border hover:bg-surface-secondary disabled:opacity-30 disabled:cursor-not-allowed">&lt;</button>
                  <span className="px-2 py-1">Page {staffPage} of {staffTotalPages}</span>
                  <button onClick={staffNext} disabled={staffPage === staffTotalPages} className="px-2 py-1 rounded border border-surface-border hover:bg-surface-secondary disabled:opacity-30 disabled:cursor-not-allowed">&gt;</button>
                </div>
              </div>
            )}
          </div>
        )}
        {staffTotal === 0 && (
          <p className="text-xs text-text-secondary mb-4">No staff added yet. Add your first staff member below.</p>
        )}
        <div className="pt-3 border-t border-surface-border">
          <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Add / Update Staff</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="email"
              value={staffForm.email}
              onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              className="rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              placeholder="Staff email"
            />
            <select
              value={staffForm.role}
              onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
              className="rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
            >
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
              <option value="owner">Owner</option>
            </select>
            <input
              type="text"
              value={staffForm.permissions}
              onChange={(e) => setStaffForm({ ...staffForm, permissions: e.target.value })}
              className="rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              placeholder="Permissions (e.g. notices, documents)"
            />
          </div>
          <PuchoButton onClick={handleAddStaff} loading={addingStaff} className="w-full mt-3">
            Add Staff
          </PuchoButton>
        </div>
      </PuchoCard>

      <div className="space-y-6">
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg">Audit Log</h3>
              <p className="text-text-tertiary text-xs mt-1">Recent system activity</p>
            </div>
            <PuchoButton variant="secondary" onClick={() => setAuditModalOpen(true)}>Log Manual Entry</PuchoButton>
          </div>
          <Table
            dataSource={auditLog.slice(0, 10)}
            columns={[
              { title: 'Time', dataIndex: 'timestamp', key: 'timestamp', render: (v) => v?.slice(0, 16) },
              { title: 'Workflow', dataIndex: 'workflow_id', key: 'workflow_id' },
              { title: 'Action', dataIndex: 'action', key: 'action', render: (v) => <Tag color="blue">{v}</Tag> },
              { title: 'Entity', key: 'entity', render: (_, r) => `${r.entity_type || ''} / ${r.entity_id || ''}` },
              { title: 'User', dataIndex: 'user', key: 'user' },
            ]}
            pagination={false}
            rowKey="id"
            size="small"
          />
        </PuchoCard>

        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Billing Ledger</h3>
            <p className="text-text-tertiary text-xs mt-1">Client invoices and payment status</p>
          </div>
          <Table
            dataSource={billingLedger.slice(0, 8)}
            columns={[
              { title: 'Invoice', dataIndex: 'invoice_no', key: 'invoice_no' },
              { title: 'Month', dataIndex: 'month', key: 'month' },
              { title: 'Amount', dataIndex: 'total', key: 'total', render: (v) => formatIndianCurrency(v) },
              { title: 'Status', dataIndex: 'status', key: 'status', render: (v) => <Tag color={v === 'paid' ? 'green' : v === 'overdue' ? 'red' : v === 'sent' ? 'blue' : 'default'}>{v}</Tag> },
              { title: 'Paid', dataIndex: 'paid_date', key: 'paid_date', render: (v) => v || '—' },
            ]}
            pagination={false}
            rowKey="id"
            size="small"
          />
        </PuchoCard>

        <PuchoCard className={`transition-all duration-300 ${remainingCredits < 100 ? 'bg-intent-danger-bg border-intent-danger-border' : 'bg-brand-50 border-brand-200'}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${remainingCredits < 100 ? 'bg-white/40' : 'bg-brand-100'}`}>
                <CreditCard className={`w-4 h-4 ${remainingCredits < 100 ? 'text-intent-danger-text' : 'text-brand-600'}`} strokeWidth={1.5} />
              </div>
              <div>
                <h3 className={`font-semibold text-lg ${remainingCredits < 100 ? 'text-intent-danger-text' : 'text-brand-800'}`}>Billing & Credits</h3>
                <p className="text-xs text-text-tertiary">{currentMonth.plan || 'Professional'} Plan</p>
              </div>
            </div>
            <PuchoButton className="text-xs px-3 py-1.5" onClick={() => toast.success('Top-up request submitted')}>
              <PlusCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
              Top Up Credits
            </PuchoButton>
          </div>

          <div className="mb-4">
            <div className="flex justify-between text-sm mb-1">
              <span className={remainingCredits < 100 ? 'text-intent-danger-text font-semibold' : 'text-brand-800 font-semibold'}>
                <TrendingUp className="w-3.5 h-3.5 inline mr-1" strokeWidth={1.5} />
                {usedCredits} used of {totalCredits}
              </span>
              <span className={remainingCredits < 100 ? 'text-intent-danger-text font-bold' : 'text-brand-800 font-bold'}>
                {remainingCredits} remaining
              </span>
            </div>
            <Progress
              percent={Math.round(creditPercent)}
              showInfo={false}
              strokeColor={remainingCredits < 100 ? '#dc2626' : '#8b5cf6'}
              trailColor={remainingCredits < 100 ? 'rgba(185,28,28,0.15)' : 'rgba(139,92,246,0.15)'}
              size="small"
            />
            <div className="flex justify-between text-[11px] text-text-tertiary mt-1">
              <span>Per credit: {formatIndianCurrency(currentMonth.cost_per_credit || 0)}</span>
              <span>Bill: {formatIndianCurrency(usedCredits * (currentMonth.cost_per_credit || 0))}</span>
            </div>
          </div>

          <Table
            dataSource={creditActions.slice(0, 6)}
            columns={[
              { title: 'Date', dataIndex: 'date', key: 'date', render: (v) => <span className="text-xs">{v}</span> },
              { title: 'Action', dataIndex: 'action', key: 'action', render: (v) => <span className="text-xs">{v}</span> },
              { title: 'Credits', dataIndex: 'credits', key: 'credits', render: (v) => <span className={`text-xs font-medium ${v === 0 ? 'text-brand-600' : v > 15 ? 'text-intent-warning-text' : 'text-text-secondary'}`}>{v === 0 ? '—' : `-${v}`}</span> },
              { title: 'Balance', dataIndex: 'remaining', key: 'remaining', render: (v) => <span className="text-xs font-mono text-text-secondary">{v}</span> },
            ]}
            pagination={false}
            rowKey="id"
            size="small"
          />
        </PuchoCard>

        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Active Subscriptions</h3>
            <p className="text-text-tertiary text-xs mt-1">{serviceSubscriptions.filter(s => s.status === 'active').length} active / {serviceSubscriptions.length} total</p>
          </div>
          <Table
            dataSource={serviceSubscriptions}
            columns={[
              { title: 'ID', dataIndex: 'id', key: 'id', render: (v) => <span className="font-mono text-xs">{v}</span> },
              { title: 'Client', dataIndex: 'client', key: 'client' },
              { title: 'Service', dataIndex: 'service', key: 'service' },
              { title: 'Price', dataIndex: 'price', key: 'price', render: (v) => formatIndianCurrency(v) },
              { title: 'End Date', dataIndex: 'endDate', key: 'endDate', render: (v) => <span className={new Date(v) < new Date() ? 'text-intent-danger-text' : ''}>{v}</span> },
              { title: 'Status', dataIndex: 'status', key: 'status', render: (v) => <Tag color={v === 'active' ? 'green' : v === 'expired' ? 'red' : 'default'}>{v}</Tag> },
              { title: 'Payment', dataIndex: 'paymentStatus', key: 'paymentStatus', render: (v) => <Tag color={v === 'Paid' ? 'green' : 'orange'}>{v}</Tag> },
              {
                title: 'Action',
                key: 'action',
                render: (_, r) => (
                  <PuchoButton
                    variant="primary"
                    className="text-xs px-3 py-1"
                    icon={RotateCw}
                    loading={renewingId === r.id}
                    onClick={() => handleRenewSubscription(r)}
                  >
                    Renew
                  </PuchoButton>
                ),
              },
            ]}
            pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (total, range) => `${range[0]}\u2013${range[1]} of ${total}` }}
            rowKey="id"
            size="small"
          />
        </PuchoCard>

        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Staff Performance</h3>
            <p className="text-text-tertiary text-xs mt-1">Weekly filing and notice response metrics</p>
          </div>
          <Table
            dataSource={staffPerformance.slice(0, 8)}
            columns={[
              { title: 'Staff', dataIndex: 'staff_name', key: 'staff_name' },
              { title: 'Week', dataIndex: 'week', key: 'week' },
              { title: 'Filed', dataIndex: 'filed_count', key: 'filed_count' },
              { title: 'Pending', dataIndex: 'pending_count', key: 'pending_count' },
              { title: 'Overdue', dataIndex: 'overdue_count', key: 'overdue_count', render: (v) => <span className={v > 0 ? 'text-intent-danger-text font-medium' : ''}>{v}</span> },
              { title: 'Notices', dataIndex: 'notices_responded', key: 'notices_responded' },
              { title: 'Score', dataIndex: 'score', key: 'score', render: (v) => <span className={v >= 80 ? 'text-intent-success-text font-semibold' : v >= 60 ? 'text-intent-warning-text font-semibold' : 'text-intent-danger-text font-semibold'}>{v}%</span> },
            ]}
            pagination={false}
            rowKey="id"
            size="small"
          />
        </PuchoCard>
      </div>

      <Modal
        title="Log Manual Entry"
        open={auditModalOpen}
        onCancel={() => setAuditModalOpen(false)}
        onOk={handleAddAuditEntry}
        okText="Add Entry"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Action</label>
            <Input
              value={manualAction}
              onChange={(e) => setManualAction(e.target.value)}
              placeholder="e.g. client_call, review_note"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Notes</label>
            <Input.TextArea
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              rows={3}
              placeholder="Details about this activity..."
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}