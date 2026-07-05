import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Tag, Drawer, Divider, Input, Modal, Form } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { Check, X, Search, Upload, FileSpreadsheet, Layers } from 'lucide-react';
import useAppStore from '../store/appStore';
import { triggerInvoiceOcr, triggerInvoiceTally, triggerInvoiceGeneration, triggerBulkInvoiceProcessing } from '../utils/api';
import { toast } from 'sonner';
import { formatIndianCurrency } from '../utils/format';

export default function InvoicesPage() {
  const storeInvoices = useAppStore((s) => s.invoices);
  const loading = useAppStore((s) => s.loading);
  const addInvoice = useAppStore((s) => s.addInvoice);
const addAuditLog = useAppStore((s) => s.addAuditLog);
  const navigate = useNavigate();
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [processing, setProcessing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [bulkForm] = Form.useForm();

  const data = useMemo(() => {
    if (!storeInvoices.length) return [];
    return storeInvoices.map((inv) => ({
      ...inv,
      amount: Number(inv.amount) || 0,
      taxAmount: Number(inv.taxAmount) || 0,
      gstin: inv.vendorGstin || inv.gstin || '',
    }));
  }, [storeInvoices]);

  const dataSource = useMemo(() =>
    data.filter(inv =>
      (inv.client ?? '').toLowerCase().includes(searchText.toLowerCase()) ||
      (inv.vendor ?? '').toLowerCase().includes(searchText.toLowerCase())
    ),
  [data, searchText]);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
    </div>
  );

  const handleAction = async (e, id, action) => {
    e.stopPropagation();
    setProcessing(true);
    try {
      if (action === 'approved') {
        await triggerInvoiceTally(id);
      }
      toast.success(`Invoice ${action}`);
    } catch (err) {
      toast.error(err.message || `Failed to ${action} invoice`);
    } finally {
      setProcessing(false);
    }
  };

  const handleBulkProcessing = async (values) => {
    const urls = (values.pdfUrls || '').split('\n').map(u => u.trim()).filter(u => u);
    if (urls.length === 0) {
      toast.error('Please enter at least one PDF URL');
      return;
    }
    setBulkProcessing(true);
    try {
      const result = await triggerBulkInvoiceProcessing({
        pdf_urls: urls,
        partner_phone: values.phone || '',
      });
      toast.success(`Bulk processing complete: ${result.processed || result.data?.processed || urls.length} processed, ${result.failed || result.data?.failed || 0} failed`);
    } catch (err) {
      toast.error(err.message || 'Bulk processing failed');
    } finally {
      setBulkProcessing(false);
      setIsBulkModalOpen(false);
      bulkForm.resetFields();
    }
  };

  const handleOcrSubmit = async () => {
    const url = window.prompt('Paste Google Drive PDF link:');
    if (!url || !url.trim()) return;
    setUploading(true);
    try {
      const invoiceId = 'INV-' + Date.now();
      await triggerInvoiceOcr(invoiceId, url.trim());
      addInvoice({
        id: invoiceId,
        client: 'Processing...',
        vendor: 'Extracting from OCR...',
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        taxAmount: 0,
        status: 'processing',
        invoiceNo: invoiceId,
        vendorGstin: '',
        category: '',
      });
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'ocr_submitted',
        entity_type: 'invoice',
        entity_name: invoiceId,
        entity_id: invoiceId,
        user: 'CA',
      });
      toast.success('OCR extraction started');
    } catch (err) {
      toast.error(err.message || 'OCR failed');
    } finally {
      setUploading(false);
    }
  };

  const columns = [
    { title: 'Client', dataIndex: 'client', key: 'client' },
    { title: 'Vendor', dataIndex: 'vendor', key: 'vendor' },
    { title: 'Date', dataIndex: 'date', key: 'date' },
    { title: 'Amount (₹)', dataIndex: 'amount', key: 'amount', render: (val) => formatIndianCurrency(val) },
    { 
      title: 'Status', 
      dataIndex: 'status', 
      key: 'status',
      render: (status) => (
        <Tag color={status === 'approved' ? 'success' : status === 'rejected' ? 'error' : 'processing'}>
          {(status ?? '').toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        record.status === 'extracted' ? (
          <div className="flex gap-2">
            <button onClick={(e) => handleAction(e, record.id, 'approved')} className="text-intent-success-text hover:bg-intent-success-bg p-1 rounded"><Check className="w-4 h-4" /></button>
            <button onClick={(e) => handleAction(e, record.id, 'rejected')} className="text-intent-danger-text hover:bg-intent-danger-bg p-1 rounded"><X className="w-4 h-4" /></button>
          </div>
        ) : (
          <button onClick={(e) => { e.stopPropagation(); setSelectedInvoice(record); }} className="text-brand-600 hover:text-brand-700 hover:bg-brand-50 px-2 py-1 rounded text-xs font-medium transition-colors">Review</button>
        )
      )
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      {/* ADDED: Search bar — filters table rows by client name / vendor name in real time */}
      <div className="flex justify-between items-center">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <Input
            placeholder="Search by client or vendor..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9 rounded-full h-10 border-surface-border hover:border-brand-200 focus:border-brand-300"
          />
        </div>
        <div className="flex gap-3">
          <PuchoButton icon={Layers} variant="secondary" onClick={() => setIsBulkModalOpen(true)}>
            Bulk Process
          </PuchoButton>
          <PuchoButton icon={Upload} variant="secondary" onClick={handleOcrSubmit} loading={uploading}>
            Send for OCR
          </PuchoButton>
          <PuchoButton icon={FileSpreadsheet} variant="primary" onClick={() => navigate('/invoices/generate')}>
            Generate Invoice
          </PuchoButton>
        </div>
      </div>

      <PuchoCard className="p-0 overflow-hidden">
        <Table 
          columns={columns} 
          dataSource={dataSource} 
          rowKey="id"
          pagination={false}
          onRow={(record) => ({
            onClick: () => setSelectedInvoice(record),
            className: 'cursor-pointer hover:bg-surface-secondary transition-colors'
          })}
        />
      </PuchoCard>

      <Drawer
        title={<span className="font-bold text-xl">Invoice Review</span>}
        placement="right"
        onClose={() => setSelectedInvoice(null)}
        open={!!selectedInvoice}
        width={600}
      >
        {selectedInvoice && (
          <div className="space-y-6">
            <div className="bg-surface-secondary rounded-lg border border-surface-border h-[350px] overflow-hidden flex flex-col">
              <div className="bg-surface-tertiary px-3 py-2 border-b border-surface-border flex justify-between items-center text-xs text-text-secondary font-mono">
                <span>{selectedInvoice.vendor.replace(/\s+/g, '_')}_Invoice.pdf</span>
                <span>Zoom: 80%</span>
              </div>
              <div className="flex-1 p-6 overflow-y-auto bg-surface font-sans text-sm text-text-primary shadow-inner relative">
                <div className="absolute inset-0 border-[4px] border-brand-500/20 pointer-events-none rounded opacity-0 hover:opacity-100 transition-opacity">
                  <div className="absolute top-2 right-2 bg-brand-500 text-white text-[10px] font-bold px-2 py-1 rounded">AI EXTRACTED REGION</div>
                </div>
                <div className="flex justify-between border-b pb-4 mb-4">
                  <div>
                    <h2 className="text-xl font-bold uppercase text-text-primary">{selectedInvoice.vendor}</h2>
                    <p className="text-xs text-text-tertiary mt-1">GSTIN: {selectedInvoice.gstin}</p>
                    <p className="text-xs text-text-tertiary">123 Business Avenue, Tech Park</p>
                  </div>
                  <div className="text-right">
                    <h1 className="text-2xl font-black text-text-muted tracking-wider">TAX INVOICE</h1>
                    <p className="mt-2 font-semibold">Inv No: {selectedInvoice.invoiceNo}</p>
                    <p>Date: {selectedInvoice.date}</p>
                  </div>
                </div>
                
                <table className="w-full text-left mb-4 text-xs">
                  <thead className="bg-surface-tertiary border-y">
                    <tr>
                      <th className="py-2 px-2">Description</th>
                      <th className="py-2 px-2">HSN</th>
                      <th className="py-2 px-2 text-right">Qty</th>
                      <th className="py-2 px-2 text-right">Rate</th>
                      <th className="py-2 px-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="border-b">
                    <tr>
                      <td className="py-3 px-2">Professional Services / Goods</td>
                      <td className="py-3 px-2">9983</td>
                      <td className="py-3 px-2 text-right">1</td>
                      <td className="py-3 px-2 text-right">{formatIndianCurrency(selectedInvoice.amount - selectedInvoice.taxAmount)}</td>
                      <td className="py-3 px-2 text-right">{formatIndianCurrency(selectedInvoice.amount - selectedInvoice.taxAmount)}</td>
                    </tr>
                  </tbody>
                </table>
                
                <div className="flex justify-end mb-8">
                  <div className="w-1/2">
                    <div className="flex justify-between py-1 text-xs"><span className="text-text-tertiary">Subtotal:</span><span>{formatIndianCurrency(selectedInvoice.amount - selectedInvoice.taxAmount)}</span></div>
                    <div className="flex justify-between py-1 text-xs"><span className="text-text-tertiary">CGST (9%):</span><span>{formatIndianCurrency(selectedInvoice.taxAmount / 2)}</span></div>
                    <div className="flex justify-between py-1 text-xs border-b"><span className="text-text-tertiary">SGST (9%):</span><span>{formatIndianCurrency(selectedInvoice.taxAmount / 2)}</span></div>
                    <div className="flex justify-between py-2 font-bold text-sm"><span className="text-text-primary">Total:</span><span>{formatIndianCurrency(selectedInvoice.amount)}</span></div>
                  </div>
                </div>
                
                <div className="text-xs text-text-muted mt-auto pt-4 border-t">
                  Computer generated invoice. No signature required.
                </div>
              </div>
            </div>

            <div className="bg-brand-50 p-4 rounded-xl border border-brand-200 relative">
              <div className="absolute top-0 right-0 bg-brand-600 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg rounded-tr-xl">100% CONFIDENCE</div>
              <h4 className="text-sm font-semibold text-brand-900 uppercase tracking-wider mb-3">AI Extracted Data</h4>
              <div className="grid grid-cols-2 gap-y-3 text-sm">
                <div>
                  <span className="text-text-tertiary block text-xs mb-0.5">Vendor Name</span>
                  <span className="font-medium text-brand-900">{selectedInvoice.vendor}</span>
                </div>
                <div>
                  <span className="text-text-tertiary block text-xs mb-0.5">Invoice Number</span>
                  <span className="font-medium text-brand-900">{selectedInvoice.invoiceNo}</span>
                </div>
                <div>
                  <span className="text-text-tertiary block text-xs mb-0.5">Date</span>
                  <span className="font-medium text-brand-900">{selectedInvoice.date}</span>
                </div>
                <div>
                  <span className="text-text-tertiary block text-xs mb-0.5">GSTIN</span>
                  <span className="font-medium text-brand-900">{selectedInvoice.gstin}</span>
                </div>
                <div>
                  <span className="text-text-tertiary block text-xs mb-0.5">Tax Amount</span>
                  <span className="font-medium text-brand-900">{formatIndianCurrency(selectedInvoice.taxAmount)}</span>
                </div>
                <div>
                  <span className="text-text-tertiary block text-xs mb-0.5">Total Amount</span>
                  <span className="font-bold text-lg text-brand-700">{formatIndianCurrency(selectedInvoice.amount)}</span>
                </div>
              </div>
            </div>

            <Divider className="my-4" />

            {selectedInvoice.status === 'extracted' ? (
              <div className="flex gap-3">
                <PuchoButton 
                  className="flex-1 bg-intent-success-text hover:bg-intent-success-text/90 border-none" 
                  icon={Check}
                  loading={processing}
                  onClick={(e) => handleAction(e, selectedInvoice.id, 'approved')}
                >
                  Approve Entry
                </PuchoButton>
                <PuchoButton 
                  className="flex-1 bg-intent-danger-text hover:bg-intent-danger-text/90 border-none" 
                  icon={X}
                  disabled={processing}
                  onClick={(e) => handleAction(e, selectedInvoice.id, 'rejected')}
                >
                  Reject & Flag
                </PuchoButton>
              </div>
            ) : (
              <div className="p-4 bg-surface-secondary rounded-lg text-center text-text-secondary font-medium">
                This invoice has already been {selectedInvoice.status}.
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Modal
        title="Bulk Invoice Processing"
        open={isBulkModalOpen}
        onCancel={() => { setIsBulkModalOpen(false); bulkForm.resetFields(); }}
        footer={null}
        destroyOnClose
      >
        <Form layout="vertical" form={bulkForm} onFinish={handleBulkProcessing} className="mt-4">
          <Form.Item
            name="pdfUrls"
            label="Invoice PDF URLs"
            rules={[{ required: true, message: 'Please enter at least one PDF URL' }]}
            extra="Paste one PDF URL per line"
          >
            <Input.TextArea placeholder="https://drive.google.com/...invoice1.pdf&#10;https://drive.google.com/...invoice2.pdf&#10;https://drive.google.com/...invoice3.pdf" rows={6} />
          </Form.Item>

          <Form.Item
            name="phone"
            label="Partner Phone (for WhatsApp summary)"
            extra="10-digit mobile number without country code"
          >
            <Input placeholder="9876543210" maxLength={10} />
          </Form.Item>

          <div className="flex justify-end gap-3 mt-6">
            <PuchoButton variant="secondary" onClick={() => { setIsBulkModalOpen(false); bulkForm.resetFields(); }} type="button">Cancel</PuchoButton>
            <PuchoButton htmlType="submit" icon={Layers} loading={bulkProcessing}>Start Bulk Processing</PuchoButton>
          </div>
        </Form>
      </Modal>
    </div>
  );
}