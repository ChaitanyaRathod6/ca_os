import { useState, useRef, useEffect, useMemo } from 'react';
import { Select, Upload, Tabs, Table, Drawer, Divider, Tag } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import useAppStore from '../store/appStore';
import { triggerGstRecon, triggerMatchBooks, triggerMismatchReport, triggerMisDistribution, triggerWhatsappMessage } from '../utils/api';
import { generateRunId, createReconRun, uploadFile } from '../utils/supabase';
import { Play, Download, AlertCircle, Search, FileSpreadsheet, Send } from 'lucide-react';
import { toast } from 'sonner';
import { formatIndianCurrency } from '../utils/format';
import * as XLSX from 'xlsx';

const { Dragger } = Upload;

export default function GstReconPage() {
  const toastRef = useRef(null);
  const initialClients = useAppStore((s) => s.clients);
  const gstReconDetails = useAppStore((s) => s.gstReconDetails);
  const gstReconRuns = useAppStore((s) => s.gstReconRuns);
  const misReports = useAppStore((s) => s.misReports);
  const loading = useAppStore((s) => s.loading);
  const addAuditLog = useAppStore((s) => s.addAuditLog);
  const [selectedClient, setSelectedClient] = useState(null);
  const [period, setPeriod] = useState('May 2026');
  const [fileList, setFileList] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [sendingWa, setSendingWa] = useState(false);
  const [creatingInvoice, setCreatingInvoice] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  const reportPeriods = useMemo(() => {
    const periods = (misReports || []).map(r => r.period).filter(Boolean);
    return [...new Set(periods)].sort().reverse();
  }, [misReports]);

  useEffect(() => {
    return () => {
      if (toastRef.current) {
        toast.dismiss(toastRef.current);
        toastRef.current = null;
      }
    };
}, []);

  return (
    <>
      {loading ? (
        <div className="flex items-center justify-center h-[60vh]">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
        </div>
      ) : (
        <div className="space-y-8 animate-fade-in pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <PuchoCard>
            <h3 className="font-semibold text-lg mb-4">Reconciliation Setup</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Select Client</label>
                <Select
                  className="w-full"
                  placeholder="Search client..."
                  options={(initialClients || []).map(c => ({ label: `${c.name ?? ''} (${c.gstin ?? ''})`, value: c.id }))}
                  onChange={setSelectedClient}
                  value={selectedClient}
                  showSearch
                  filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes((input ?? '').toLowerCase())}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Period</label>
                <Select
                  className="w-full"
                  options={['May 2026', 'April 2026', 'March 2026'].map(m => ({ label: m, value: m }))}
                  value={period}
                  onChange={setPeriod}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Upload GSTR-2B JSON/Excel</label>
                <Dragger
                  beforeUpload={(file) => {
                    setFileList([file]);
                    return false;
                  }}
                  fileList={fileList}
                  onRemove={() => setFileList([])}
                >
                  <p className="ant-upload-drag-icon">
                    <InboxOutlined className="text-brand-500" />
                  </p>
                  <p className="ant-upload-text">Click or drag GSTR-2B file here</p>
                </Dragger>
              </div>
              
              <div className="pt-2">
                <PuchoButton 
                  className="w-full" 
                  icon={Play} 
                  onClick={handleRunRecon}
                  disabled={isRunning}
                >
                  {isRunning ? 'Running...' : 'Run GST Reconciliation'}
                </PuchoButton>
                <p className="text-center text-xs text-text-tertiary mt-2">≈ 5 credits will be used</p>
              </div>
            </div>
          </PuchoCard>
        </div>

        <div className="lg:col-span-2">
          {result ? (
            <div className="space-y-6">
              <PuchoCard className="bg-intent-danger-bg border-intent-danger-border shadow-none">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-intent-danger-bg ring-1 ring-intent-danger-border flex items-center justify-center text-intent-danger-text">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-intent-danger-text">{formatIndianCurrency(result.itcAtRisk)}</h2>
                      <p className="text-intent-danger-text font-medium">Total ITC at Risk</p>
                    </div>
                  </div>
                  <PuchoButton
                    variant="secondary"
                    icon={FileSpreadsheet}
                    onClick={async () => {
                      try {
                        await triggerMismatchReport(result.runId || 'latest');
                        toast.success('Mismatch report generated');
                      } catch (e) {
                        toast.error(e.message || 'Failed to generate report');
                      }
                    }}
                  >
                    Mismatch Report
                  </PuchoButton>
                </div>
              </PuchoCard>

              <PuchoCard className="p-0 overflow-hidden">
                <Tabs defaultActiveKey="2" className="px-5 pt-2">
                  <Tabs.TabPane tab="Matched" key="1">
                    <Table 
                      dataSource={result.matched} columns={columns} pagination={false} rowKey="id" 
                      onRow={(record) => ({ onClick: () => setSelectedVendor(record), className: 'cursor-pointer hover:bg-surface-secondary' })}
                    />
                  </Tabs.TabPane>
                  <Tabs.TabPane tab={`Missing in Books (${result.missingInBooks.length})`} key="2">
                    <Table 
                      dataSource={result.missingInBooks} columns={columns} pagination={false} rowKey="id" 
                      onRow={(record) => ({ onClick: () => setSelectedVendor(record), className: 'cursor-pointer hover:bg-surface-secondary' })}
                    />
                  </Tabs.TabPane>
                  <Tabs.TabPane tab={`Vendor Not Filed (${result.vendorNotFiled.length})`} key="3">
                    <Table 
                      dataSource={result.vendorNotFiled} columns={columns} pagination={false} rowKey="id" 
                      onRow={(record) => ({ onClick: () => setSelectedVendor(record), className: 'cursor-pointer hover:bg-surface-secondary' })}
                    />
                  </Tabs.TabPane>
                  <Tabs.TabPane tab="Value Mismatch" key="4">
                    <Table 
                      dataSource={result.valueMismatch} columns={columns} pagination={false} rowKey="id" 
                      onRow={(record) => ({ onClick: () => setSelectedVendor(record), className: 'cursor-pointer hover:bg-surface-secondary' })}
                    />
                  </Tabs.TabPane>
                </Tabs>
                <div className="p-5 border-t border-surface-border flex justify-end gap-3">
                  <PuchoButton variant="secondary" icon={Download} onClick={handleExportExcel} loading={exporting}>Export Excel</PuchoButton>
                  <PuchoButton onClick={handleSendReport} loading={sendingReport}>Send Report to Client</PuchoButton>
                </div>
              </PuchoCard>
            </div>
          ) : (
            <PuchoCard className="h-full flex flex-col items-center justify-center min-h-[400px] bg-surface-secondary border-dashed">
              <Search className="w-12 h-12 text-text-muted mb-4" />
              <h3 className="text-lg font-medium text-text-primary">No Recon Data</h3>
              <p className="text-text-secondary max-w-sm text-center mt-2">Select a client and upload their GSTR-2B to run the reconciliation AI engine.</p>
            </PuchoCard>
          )}
        </div>
      </div>

      {gstReconRuns.length > 0 && (
        <PuchoCard className="p-0 overflow-hidden">
          <div className="p-5 border-b border-surface-border">
            <h3 className="font-semibold text-lg">Recent Recon Runs</h3>
            <p className="text-text-secondary text-xs mt-1">Run-level summary (same data as dashboard chart)</p>
          </div>
          <Table
            dataSource={gstReconRuns.slice(0, 10)}
            columns={[
              { title: 'Client', dataIndex: 'client', key: 'client' },
              { title: 'Period', dataIndex: 'period', key: 'period' },
              { title: 'Run Date', dataIndex: 'run_date', key: 'run_date' },
              { title: 'Matched', dataIndex: 'matched_count', key: 'matched_count' },
              { title: 'Mismatched', dataIndex: 'mismatched_count', key: 'mismatched_count' },
              { title: 'ITC at Risk', key: 'itc_at_risk', render: (_, r) => <span className="text-intent-danger-text font-semibold">{formatIndianCurrency(r.itc_at_risk || 0)}</span> },
              { title: 'Status', dataIndex: 'status', key: 'status', render: (v) => <Tag color={v === 'completed' ? 'green' : 'orange'}>{v?.replace(/_/g, ' ') ?? ''}</Tag> },
            ]}
            pagination={false}
            rowKey="id"
            size="small"
          />
        </PuchoCard>
      )}

      <PuchoCard className="p-0 overflow-hidden">
        <div className="p-5 border-b border-surface-border">
          <h3 className="font-semibold text-lg">Detailed Reconciliation History</h3>
          <p className="text-text-secondary text-xs mt-1">Per-vendor line item details</p>
        </div>
        {gstReconDetails.length > 0 ? (
          <Table
            dataSource={gstReconDetails.slice(0, 8)}
            columns={[
              { title: 'Run ID', dataIndex: 'run_id', key: 'run_id' },
              { title: 'Vendor', dataIndex: 'vendor_name', key: 'vendor_name' },
              { title: 'Invoice', dataIndex: 'invoice_no', key: 'invoice_no' },
              { title: 'GSTR-2B', key: 'gst2b_val', render: (_, r) => formatIndianCurrency(r.tax_amount) },
              { title: 'Books', key: 'books_val', render: (_, r) => formatIndianCurrency(r.books_tax) },
              { title: 'Status', dataIndex: 'match_status', key: 'match_status', render: (v) => <Tag color={v === 'matched' ? 'green' : 'red'}>{v?.replace(/_/g, ' ') ?? ''}</Tag> },
              { title: 'Action', dataIndex: 'action_taken', key: 'action_taken' },
            ]}
            pagination={false}
            rowKey="id"
            size="small"
          />
        ) : (
          <div className="p-8 text-center text-text-muted">
            <FileSpreadsheet className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No detailed vendor records available yet.</p>
          </div>
        )}
      </PuchoCard>

      <Drawer
        title={<span className="font-bold text-xl">Vendor Details</span>}
        placement="right"
        onClose={() => setSelectedVendor(null)}
        open={!!selectedVendor}
        width={400}
      >
        {selectedVendor && (
          <div className="space-y-6">
            <div className="bg-surface-secondary p-5 rounded-xl border border-surface-border">
              <h2 className="text-lg font-bold text-text-primary mb-1">{selectedVendor.vendor}</h2>
              <p className="text-text-secondary font-mono text-sm mb-4">GSTIN: {selectedVendor.gstin}</p>
              
              <div className="grid grid-cols-2 gap-4 text-sm bg-surface p-3 rounded border border-surface-border">
                <div>
                  <div className="text-xs text-text-tertiary uppercase tracking-wider mb-1">Invoice</div>
                  <div className="font-semibold">{selectedVendor.invoice}</div>
                </div>
                <div>
                  <div className="text-xs text-text-tertiary uppercase tracking-wider mb-1">Date</div>
                  <div className="font-semibold">{selectedVendor.date}</div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Reconciliation Status</h4>
              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center p-3 border border-surface-border rounded-lg">
                  <span className="text-text-secondary">As per GSTR-2B</span>
                  <span className="font-bold text-text-primary">{formatIndianCurrency(selectedVendor.gst2b)}</span>
                </div>
                <div className="flex justify-between items-center p-3 border border-surface-border rounded-lg">
                  <span className="text-text-secondary">As per Books</span>
                  <span className="font-bold text-text-primary">{formatIndianCurrency(selectedVendor.books)}</span>
                </div>
                <div className={`flex justify-between items-center p-3 border rounded-lg ${selectedVendor.diff !== 0 ? 'bg-intent-danger-bg border-intent-danger-border' : 'bg-intent-success-bg border-intent-success-border'}`}>
                  <span className={selectedVendor.diff !== 0 ? 'text-intent-danger-text font-medium' : 'text-intent-success-text font-medium'}>Difference</span>
                  <span className={`font-bold ${selectedVendor.diff !== 0 ? 'text-intent-danger-text' : 'text-intent-success-text'}`}>{formatIndianCurrency(Math.abs(selectedVendor.diff))}</span>
                </div>
              </div>
            </div>

            <Divider />

            <div className="flex flex-col gap-3">
              <PuchoButton icon={Send} onClick={handleSendWa} loading={sendingWa} className="w-full bg-intent-success-text hover:bg-intent-success-text/90 border-none">Send WhatsApp Reminder to Vendor</PuchoButton>
              <PuchoButton variant="secondary" onClick={handleCreateInvoice} loading={creatingInvoice} className="w-full">Create Missing Invoice Entry</PuchoButton>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )}
</>
  );
}