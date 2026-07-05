import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Select, Table, Input, Divider } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { FileSpreadsheet, Plus, Trash2, ArrowLeft } from 'lucide-react';
import useAppStore from '../store/appStore';
import { triggerInvoiceGeneration } from '../utils/api';
import { toast } from 'sonner';
import { formatIndianCurrency } from '../utils/format';

const HSN_OPTIONS = [
  { value: '9983', label: '9983 - Professional Services' },
  { value: '9982', label: '9982 - Legal & Accounting' },
  { value: '9971', label: '9971 - Financial Services' },
  { value: '9981', label: '9981 - R&D Services' },
  { value: '9999', label: '9999 - Other Services' },
];

export default function GenerateInvoicePage() {
  const navigate = useNavigate();
  const clients = useAppStore((s) => s.clients);
  const addInvoice = useAppStore((s) => s.addInvoice);
  const addAuditLog = useAppStore((s) => s.addAuditLog);
  const [clientId, setClientId] = useState(null);
  const [items, setItems] = useState([{ key: 1, description: '', hsn: '9983', amount: '' }]);
  const [period, setPeriod] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const selectedClient = clients.find((c) => c.id === clientId);

  const addItem = () => {
    const nextKey = Math.max(0, ...items.map((i) => i.key)) + 1;
    setItems([...items, { key: nextKey, description: '', hsn: '9983', amount: '' }]);
  };

  const removeItem = (key) => {
    if (items.length <= 1) return;
    setItems(items.filter((i) => i.key !== key));
  };

  const updateItem = (key, field, value) => {
    setItems(items.map((i) => (i.key === key ? { ...i, [field]: value } : i)));
  };

  const subtotal = items.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  const cgst = Math.round(subtotal * 0.09 * 100) / 100;
  const sgst = Math.round(subtotal * 0.09 * 100) / 100;
  const total = subtotal + cgst + sgst;

  const handleSubmit = async () => {
    if (!clientId) { toast.error('Please select a client'); return; }
    const validItems = items.filter((i) => i.description.trim() && Number(i.amount) > 0);
    if (validItems.length === 0) { toast.error('Please add at least one line item'); return; }
    if (!period.trim()) { toast.error('Please enter billing period'); return; }

    setSubmitting(true);
    try {
      const payload = {
        client_id: clientId,
        items: validItems.map((i) => ({ description: i.description.trim(), hsn: i.hsn, amount: Number(i.amount) })),
        period: period.trim(),
      };
      const res = await triggerInvoiceGeneration(payload);
      const data = res.data || res.body || res;
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 30);
      const invoiceNo = data?.invoice_no || data?.invoiceNo || data?.invoice_number || `INV-${Date.now().toString(36).toUpperCase()}`;
      const invoiceId = data?.invoice_id || data?.id || invoiceNo;
      const invoiceDate = data?.date || data?.invoiceDate || new Date().toISOString().slice(0, 10);
      const taxAmount = Number(data?.taxAmount ?? data?.tax_amount ?? cgst + sgst) || 0;
      const invoiceTotal = Number(data?.total ?? total) || total;
      const invoiceAmount = Number(data?.subtotal ?? data?.billing_amount ?? invoiceTotal - taxAmount) || 0;
      const invoiceRecord = {
        id: invoiceId,
        owner_id: selectedClient.owner_id,
        client_id: clientId,
        client: selectedClient.name,
        vendor: data?.vendor || data?.firmName || 'CA Practice',
        date: invoiceDate,
        amount: invoiceAmount,
        taxAmount,
        total: invoiceTotal,
        status: data?.status || 'pending',
        invoiceNo,
        vendorGstin: data?.vendorGstin || data?.vendor_gstin || '',
        category: data?.category || 'Sales',
      };
      addInvoice(invoiceRecord);
      setResult({
        invoice_no: invoiceNo,
        client_name: selectedClient.name,
        total: invoiceTotal,
        due_date: data?.due_date || dueDate.toISOString().slice(0, 10),
        message: data?.message || '',
      });
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'invoice_generated',
        entity_type: 'invoice',
        entity_name: selectedClient.name,
        entity_id: clientId,
        user: 'CA',
      });
      toast.success('Invoice generated successfully');
    } catch (err) {
      toast.error(err.message || 'Invoice generation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const itemColumns = [
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      width: '40%',
      render: (val, record) => (
        <Input
          placeholder="e.g. GST Filing - June 2026"
          value={val}
          onChange={(e) => updateItem(record.key, 'description', e.target.value)}
          className="rounded-xl"
        />
      ),
    },
    {
      title: 'HSN',
      dataIndex: 'hsn',
      key: 'hsn',
      width: '25%',
      render: (val, record) => (
        <Select
          value={val}
          onChange={(v) => updateItem(record.key, 'hsn', v)}
          options={HSN_OPTIONS}
          className="w-full"
        />
      ),
    },
    {
      title: 'Amount (₹)',
      dataIndex: 'amount',
      key: 'amount',
      width: '25%',
      render: (val, record) => (
        <Input
          type="number"
          placeholder="0"
          value={val}
          onChange={(e) => updateItem(record.key, 'amount', e.target.value)}
          className="rounded-xl"
        />
      ),
    },
    {
      title: '',
      key: 'action',
      width: '10%',
      render: (_, record) => (
        <button
          onClick={() => removeItem(record.key)}
          disabled={items.length <= 1}
          className="p-1.5 rounded-lg text-text-muted hover:text-intent-danger-text hover:bg-intent-danger-bg disabled:opacity-30 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in pb-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/invoices')}
          className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-secondary transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <div className="text-2xl font-bold text-text-primary">Generate Invoice</div>
          <p className="text-sm text-text-tertiary mt-0.5">Create a new invoice for a client</p>
        </div>
      </div>

      {result ? (
        <PuchoCard>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-intent-success-bg flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-intent-success-text" />
              </div>
              <div>
                <h3 className="font-semibold text-intent-success-text text-lg">Invoice Generated</h3>
                <p className="text-sm text-text-tertiary">{result.invoice_no}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-surface-secondary rounded-xl p-4">
              <div>
                <span className="text-xs text-text-tertiary block mb-0.5">Invoice No</span>
                <span className="font-semibold text-text-primary">{result.invoice_no}</span>
              </div>
              <div>
                <span className="text-xs text-text-tertiary block mb-0.5">Client</span>
                <span className="font-semibold text-text-primary">{result.client_name}</span>
              </div>
              <div>
                <span className="text-xs text-text-tertiary block mb-0.5">Total Amount</span>
                <span className="font-bold text-brand-700 text-lg">{formatIndianCurrency(result.total)}</span>
              </div>
              <div>
                <span className="text-xs text-text-tertiary block mb-0.5">Due Date</span>
                <span className="font-semibold text-text-primary">{result.due_date}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <PuchoButton variant="secondary" onClick={() => { setResult(null); setItems([{ key: 1, description: '', hsn: '9983', amount: '' }]); setPeriod(''); setClientId(null); }}>
                Generate Another
              </PuchoButton>
              <PuchoButton onClick={() => navigate('/invoices')}>
                View Invoices
              </PuchoButton>
            </div>
          </div>
        </PuchoCard>
      ) : (
        <PuchoCard>
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Client</label>
              <Select
                showSearch
                placeholder="Select a client..."
                value={clientId}
                onChange={setClientId}
                optionFilterProp="label"
                options={clients.map((c) => ({ value: c.id, label: c.name }))}
                className="w-full"
                size="large"
              />
            </div>

            {selectedClient && (
              <div className="flex gap-4 text-xs text-text-tertiary bg-surface-secondary rounded-xl px-4 py-2">
                {selectedClient.gstin && <span>GSTIN: <span className="text-text-secondary font-medium">{selectedClient.gstin}</span></span>}
                {selectedClient.pan && <span>PAN: <span className="text-text-secondary font-medium">{selectedClient.pan}</span></span>}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Billing Period</label>
              <Input
                placeholder="e.g. June 2026"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="rounded-xl"
                size="large"
              />
            </div>

            <Divider className="my-2" />

            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-sm font-medium text-text-primary">Line Items</label>
                <button
                  onClick={addItem}
                  className="inline-flex items-center gap-1 text-sm text-brand-600 hover:text-brand-700 font-medium transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Item
                </button>
              </div>
              <Table
                columns={itemColumns}
                dataSource={items}
                rowKey="key"
                pagination={false}
                size="small"
                className="invoice-items-table"
              />
            </div>

            <div className="bg-surface-secondary rounded-xl p-4 space-y-1.5">
              <div className="flex justify-between text-sm text-text-tertiary">
                <span>Subtotal</span>
                <span>{formatIndianCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-text-tertiary">
                <span>CGST (9%)</span>
                <span>{formatIndianCurrency(cgst)}</span>
              </div>
              <div className="flex justify-between text-sm text-text-tertiary">
                <span>SGST (9%)</span>
                <span>{formatIndianCurrency(sgst)}</span>
              </div>
              <Divider className="my-2" />
              <div className="flex justify-between font-bold text-text-primary">
                <span>Total</span>
                <span className="text-lg">{formatIndianCurrency(total)}</span>
              </div>
            </div>

            <PuchoButton
              icon={FileSpreadsheet}
              className="w-full justify-center"
              onClick={handleSubmit}
              loading={submitting}
            >
              Generate Invoice
            </PuchoButton>
          </div>
        </PuchoCard>
      )}
    </div>
  );
}
