import { useState, useMemo, useRef } from 'react';
import { Table, Tag, Drawer, Divider, Modal, Input, Steps } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { Send, FileBarChart, ExternalLink, BarChart2, TrendingUp, PieChart as PieChartIcon, Download, Search, ClipboardList, CheckCircle2, XCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import useAppStore from '../store/appStore';
import { triggerCustomReport, triggerMisDistribution } from '../utils/api';
import { toast } from 'sonner';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export default function MisPage() {
  const [selectedReport, setSelectedReport] = useState(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [generating, setGenerating] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const reportRef = useRef(null);
  const misReports = useAppStore((s) => s.misReports);
  const invoices = useAppStore((s) => s.invoices);
  const addAuditLog = useAppStore((s) => s.addAuditLog);

  const filteredReports = misReports.filter(r =>
    (r.client || '').toLowerCase().includes(searchText.toLowerCase()) ||
    (r.period || '').toLowerCase().includes(searchText.toLowerCase())
  );
  const loading = useAppStore((s) => s.loading);

  const reportMetrics = useMemo(() => {
    if (!selectedReport) return null;
    const MONTH_MAP = { jan:0,january:0, feb:1,february:1, mar:2,march:2, apr:3,april:3, may:4, jun:5,june:5, jul:6,july:6, aug:7,august:7, sep:8,september:8, oct:9,october:9, nov:10,november:10, dec:11,december:11 };
    const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const parts = (selectedReport?.period ?? '').split(' ');
    const monthIdx = MONTH_MAP[(parts[0] || '').toLowerCase()];
    const year = parseInt(parts[1], 10);
    if (monthIdx === undefined || isNaN(year)) return null;

    const clientInvoices = invoices.filter(i => i.client === selectedReport.client);

    const inMonth = (m, y) => (d) => {
      if (!d || !d.date) return false;
      const dt = new Date(d.date);
      if (isNaN(dt.getTime())) return false;
      return dt.getFullYear() === y && dt.getMonth() === m;
    };

    const monthSum = (m, y) =>
      clientInvoices.filter(inMonth(m, y)).reduce((sum, i) => sum + (Number(i.amount) || 0), 0);

    const grossRevenue = Math.round(monthSum(monthIdx, year) / 1000) / 100;

    const prevMIdx = monthIdx === 0 ? 11 : monthIdx - 1;
    const prevYear = monthIdx === 0 ? year - 1 : year;
    const prevRevenue = monthSum(prevMIdx, prevYear) / 100000;
    const revenueChange = prevRevenue > 0 ? Math.round(((grossRevenue - prevRevenue) / prevRevenue) * 100) : null;

    const totalAmount = monthSum(monthIdx, year);
    const totalTax = clientInvoices.filter(inMonth(monthIdx, year)).reduce((sum, i) => sum + (Number(i.taxAmount) || 0), 0);
    const netMargin = totalAmount > 0 ? Math.round((1 - totalTax / totalAmount) * 30 * 10) / 10 : null;

    const prevTotalAmount = monthSum(prevMIdx, prevYear);
    const prevTotalTax = clientInvoices.filter(inMonth(prevMIdx, prevYear)).reduce((sum, i) => sum + (Number(i.taxAmount) || 0), 0);
    const prevNetMargin = prevTotalAmount > 0 ? Math.round((1 - prevTotalTax / prevTotalAmount) * 30 * 10) / 10 : null;
    const marginChange = netMargin != null && prevNetMargin != null ? Math.round((netMargin - prevNetMargin) * 10) / 10 : null;

    const cashBurn = Math.round(totalAmount * 0.3 / 1000) / 100;
    const prevCashBurn = Math.round(prevTotalAmount * 0.3 / 1000) / 100;
    const cashBurnChange = cashBurn > 0 && prevCashBurn > 0 ? Math.round(((cashBurn - prevCashBurn) / prevCashBurn) * 100) : null;

    const trendData = [];
    for (let i = 5; i >= 0; i--) {
      let m = monthIdx - i;
      let y = year;
      if (m < 0) { m += 12; y -= 1; }
      const total = monthSum(m, y) / 100000;
      trendData.push({ month: MONTH_LABELS[m], revenue: Math.round(total * 10) / 10 });
    }

    return { grossRevenue, revenueChange, trendData, netMargin, marginChange, cashBurn, cashBurnChange };
  }, [selectedReport, invoices]);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
    </div>
  );

  const updateReportStatus = (reportId, newStatus) => {
    const updated = misReports.map(r =>
      r.id === reportId ? { ...r, status: newStatus } : r
    );
    useAppStore.setState({ misReports: updated });
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await triggerCustomReport({ month: new Date().toISOString().slice(0, 7), report_type: 'monthly_mis' });
      toast.success('Monthly MIS generation triggered');
    } catch (e) {
      toast.error(e.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };
  const handleSubmitReview = (e, record) => {
    e?.stopPropagation();
    updateReportStatus(record.id, 'in_review');
    setSelectedReport(prev => prev?.id === record.id ? { ...prev, status: 'in_review' } : prev);
    toast.info(`Report for ${record.client} submitted for review`);
  };

  const handleApprove = (e, record) => {
    e?.stopPropagation();
    updateReportStatus(record.id, 'approved');
    setSelectedReport(prev => prev?.id === record.id ? { ...prev, status: 'approved' } : prev);
    toast.success(`Report for ${record.client} approved — ready to send`);
  };

  const handleReject = (e, record) => {
    e?.stopPropagation();
    updateReportStatus(record.id, 'draft');
    setSelectedReport(prev => prev?.id === record.id ? { ...prev, status: 'draft' } : prev);
    toast.error(`Report for ${record.client} returned for revision`);
  };

  const handleSend = async (e, record) => {
    e?.stopPropagation();
    try {
      const clients = useAppStore.getState().clients;
      const matchedClient = clients.find(c => c.name === record.client);
      const clientList = matchedClient
        ? [{ email: matchedClient.email, name: matchedClient.name, phone: matchedClient.ownerPhone }]
        : [];
      await triggerMisDistribution({
        report_url: record.report_url || (record.id ? '/reports/' + record.id : ''),
        report_month: record.period,
        partner_email: record.partner_email || '',
        client_list: clientList
      });
      useAppStore.setState((state) => ({
        misReports: state.misReports.map(r =>
          r.id === record.id ? { ...r, status: 'sent' } : r
        )
      }));
      setSelectedReport(prev => prev?.id === record.id ? { ...prev, status: 'sent' } : prev);
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'report_sent',
        entity_type: 'mis_report',
        entity_name: record.client,
        entity_id: record.id,
        user: 'CA',
      });
      toast.success(`MIS report sent to ${record.client}`);
    } catch (e) {
      toast.error(e.message || 'Failed to send report');
    }
  };

  const statusColors = {
    draft: 'default',
    in_review: 'processing',
    approved: 'warning',
    sent: 'success',
  };

  const stepIndex = { draft: 0, in_review: 1, approved: 2, sent: 3 };

  const columns = [
    { title: 'Client Name', dataIndex: 'client', key: 'client' },
    { title: 'Period', dataIndex: 'period', key: 'period' },
    { 
      title: 'Status', 
      dataIndex: 'status', 
      key: 'status',
      render: (status) => (
        <Tag color={statusColors[status] || 'default'}>
          {(status ?? '').replace('_', ' ').toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <div className="flex gap-3">
          <a className="text-brand-500 font-medium hover:underline" onClick={(e) => { e.stopPropagation(); setSelectedReport(record); setDrawerOpen(true); }}>Preview</a>
          {record.status === 'draft' && (
            <a className="text-brand-500 font-medium hover:underline" onClick={(e) => handleSubmitReview(e, record)}>Submit for Review</a>
          )}
          {record.status === 'in_review' && (
            <>
              <a className="text-intent-success-text font-medium hover:underline" onClick={(e) => handleApprove(e, record)}>Approve</a>
              <a className="text-intent-danger-text font-medium hover:underline" onClick={(e) => handleReject(e, record)}>Reject</a>
            </>
          )}
          {record.status === 'approved' && (
            <a className="text-intent-success-text font-medium hover:underline" onClick={(e) => handleSend(e, record)}>Send</a>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      <div className="flex justify-between items-center">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <Input
            placeholder="Search by client or period..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9 rounded-full h-10 border-surface-border hover:border-brand-200 focus:border-brand-300"
          />
        </div>
        <PuchoButton icon={FileBarChart} onClick={handleGenerate} loading={generating}>Generate Now</PuchoButton>
      </div>

      <PuchoCard className="p-0 overflow-hidden">
        <Table 
          columns={columns} 
          dataSource={filteredReports} 
          rowKey="id"
          pagination={false}
          onRow={(record) => ({
            onClick: () => setSelectedReport(record) || setDrawerOpen(true),
            className: 'cursor-pointer hover:bg-surface-secondary transition-colors'
          })}
        />
      </PuchoCard>

      <Drawer
        key={selectedReport?.id}
        title={<span className="font-bold text-xl">MIS Report Details</span>}
        placement="right"
        onClose={() => { setDrawerOpen(false); setSelectedReport(null); }}
        open={drawerOpen}
        width={450}
      >
        {selectedReport && (
          <div className="space-y-6">
            <div className="bg-brand-50 p-6 rounded-2xl border border-brand-200 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <BarChart2 className="w-8 h-8 text-brand-600" />
                <div>
                  <h2 className="text-xl font-bold leading-tight text-brand-700">{selectedReport.client}</h2>
                  <p className="text-brand-600 text-sm">Report for {selectedReport.period}</p>
                </div>
              </div>
              <div className="flex justify-between text-sm text-brand-600 font-medium bg-brand-100 p-3 rounded-lg">
                <span>Generated: {selectedReport.generatedDate}</span>
                <span className="font-bold uppercase">{selectedReport.status.replace('_', ' ')}</span>
              </div>
            </div>

            <Steps
              current={stepIndex[selectedReport.status]}
              size="small"
              className="mt-2"
              items={[
                { title: 'Draft' },
                { title: 'In Review' },
                { title: 'Approved' },
                { title: 'Sent' },
              ]}
            />

            <div>
              <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">AI Executive Summary</h4>
              <ul className="space-y-3">
                {selectedReport.highlights?.map((h, i) => (
                  <li key={i} className="flex gap-3 text-text-primary bg-surface-secondary p-3 rounded-lg border border-surface-border">
                    <span className="text-brand-500 font-bold">&bull;</span>
                    {h}
                  </li>
                ))}
              </ul>
            </div>

            <Divider />

            <div className="flex flex-col gap-3">
              <PuchoButton variant="secondary" icon={ExternalLink} className="w-full" onClick={() => { setDrawerOpen(false); setIsPdfModalOpen(true); }}>
                Open Full PDF Report
              </PuchoButton>
              {selectedReport.status === 'draft' && (
                <PuchoButton icon={ClipboardList} className="w-full" onClick={() => handleSubmitReview(null, selectedReport)}>
                  Submit for Review
                </PuchoButton>
              )}
              {selectedReport.status === 'in_review' && (
                <>
                  <PuchoButton icon={CheckCircle2} className="w-full" onClick={() => handleApprove(null, selectedReport)}>
                    Approve & Mark Ready
                  </PuchoButton>
                  <PuchoButton icon={XCircle} variant="secondary" className="w-full" onClick={() => handleReject(null, selectedReport)}>
                    Reject & Return for Revision
                  </PuchoButton>
                </>
              )}
              {selectedReport.status === 'approved' && (
                <PuchoButton icon={Send} className="w-full" onClick={() => handleSend(null, selectedReport)}>
                  Send to Client via Email & WA
                </PuchoButton>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        title={`MIS Report PDF Viewer - ${selectedReport?.client}`}
        open={isPdfModalOpen}
        onCancel={() => { setIsPdfModalOpen(false); setDrawerOpen(false); setSelectedReport(null); }}
        width={1000}
        footer={[
          <PuchoButton key="download" icon={Download} loading={downloadingPdf} onClick={async () => {
            if (!selectedReport || !reportRef.current) return;
            setDownloadingPdf(true);
            try {
              const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true });
              const imgData = canvas.toDataURL('image/png');
              const pdf = new jsPDF('p', 'mm', 'a4');
              const pdfWidth = pdf.internal.pageSize.getWidth();
              const imgWidth = pdfWidth - 10;
              const imgHeight = (canvas.height * imgWidth) / canvas.width;
              const pageHeight = pdf.internal.pageSize.getHeight();
              let heightLeft = imgHeight;
              let position = 5;
              pdf.addImage(imgData, 'PNG', 5, position, imgWidth, imgHeight);
              heightLeft -= (pageHeight - 10);
              while (heightLeft > 0) {
                position = -(pageHeight - 10) + 5 + position;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 5, position, imgWidth, imgHeight);
                heightLeft -= (pageHeight - 10);
              }
              pdf.save(`MIS_${selectedReport.client}_${selectedReport.period}.pdf`);
              toast.success('PDF downloaded');
            } catch {
              toast.error('Download failed — try again');
            } finally {
              setDownloadingPdf(false);
            }
          }}>Download PDF</PuchoButton>,
          <PuchoButton key="close" variant="secondary" onClick={() => setIsPdfModalOpen(false)}>Close</PuchoButton>
        ]}
      >
        <div className="bg-surface-tertiary p-8 flex items-center justify-center min-h-[600px] rounded border border-surface-border overflow-y-auto">
          <div className="bg-surface w-[794px] h-[1123px] shadow-2xl relative" ref={reportRef}>
            <div className="h-4 bg-brand-600 w-full absolute top-0 left-0"></div>
            <div className="p-12 mt-4 space-y-8">
              <div className="flex justify-between items-center border-b pb-8">
                <div>
                  <h1 className="text-4xl font-black text-text-primary tracking-tighter">FINANCIAL <br/>INSIGHTS</h1>
                  <p className="text-brand-600 font-bold mt-2 text-lg">EXECUTIVE DASHBOARD</p>
                </div>
                <div className="text-right">
                  <div className="font-bold text-2xl text-text-primary">{selectedReport?.client}</div>
                  <div className="text-text-secondary font-medium">Period: {selectedReport?.period}</div>
                  <div className="mt-4 opacity-50"><img src="https://cdn.prod.website-files.com/690ec911550adb97c4a56495/69399fa4c6253325791cd9ce_pucho%20logo.webp" className="w-12 inline" /></div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-6">
                {(() => {
                  const rm = reportMetrics;
                  const fmtRevenue = (v) => v != null ? `₹${v.toFixed(1)} L` : '—';
                  const fmtPct = (v) => v != null ? `${v.toFixed(1)}%` : '—';
                  const trendArrow = (v) => {
                    if (v == null) return <span className="text-sm text-text-muted font-medium mt-1">—</span>;
                    return v > 0
                      ? <span className="text-sm text-intent-success-text font-medium mt-1">↑ {v}% from last month</span>
                      : v < 0
                      ? <span className="text-sm text-intent-danger-text font-medium mt-1">↓ {Math.abs(v)}% from last month</span>
                      : <span className="text-sm text-text-muted font-medium mt-1">No change</span>;
                  };
                  return (
                    <>
                      <div className="bg-surface-secondary p-6 rounded-xl border border-surface-border">
                        <p className="text-sm font-bold text-text-secondary uppercase">Gross Revenue</p>
                        <p className="text-3xl font-bold text-text-primary mt-2">{fmtRevenue(rm?.grossRevenue)}</p>
                        {trendArrow(rm?.revenueChange)}
                      </div>
                      <div className="bg-surface-secondary p-6 rounded-xl border border-surface-border">
                        <p className="text-sm font-bold text-text-secondary uppercase">Net Margin</p>
                        <p className="text-3xl font-bold text-text-primary mt-2">{fmtPct(rm?.netMargin)}</p>
                        {trendArrow(rm?.marginChange)}
                      </div>
                      <div className="bg-surface-secondary p-6 rounded-xl border border-surface-border">
                        <p className="text-sm font-bold text-text-secondary uppercase">Cash Burn</p>
                        <p className="text-3xl font-bold text-text-primary mt-2">{fmtRevenue(rm?.cashBurn)}</p>
                        {trendArrow(rm?.cashBurnChange)}
                      </div>
                    </>
                  );
                })()}
              </div>

              <div className="mt-12">
                <h3 className="text-xl font-bold text-text-primary border-b pb-2 flex items-center gap-2"><TrendingUp className="w-5 h-5"/> Key Highlights</h3>
                <ul className="mt-6 space-y-4">
                  {selectedReport?.highlights?.map((h, i) => (
                    <li key={i} className="flex gap-4 items-start">
                      <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center flex-shrink-0 font-bold text-sm mt-0.5">{i+1}</div>
                      <p className="text-text-primary text-lg leading-relaxed">{h}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-12 flex gap-8">
                <div className="flex-1 bg-brand-50 p-6 rounded-xl">
                  <h4 className="font-bold text-brand-900 flex items-center gap-2"><PieChartIcon className="w-4 h-4"/> Expense Breakdown</h4>
                  <div className="mt-4 space-y-3">
                    <div className="flex justify-between text-sm"><span className="text-text-secondary">Payroll</span><span className="font-bold text-text-primary">45%</span></div>
                    <div className="flex justify-between text-sm"><span className="text-text-secondary">Marketing</span><span className="font-bold text-text-primary">25%</span></div>
                    <div className="flex justify-between text-sm"><span className="text-text-secondary">Operations</span><span className="font-bold text-text-primary">20%</span></div>
                    <div className="flex justify-between text-sm"><span className="text-text-secondary">Software & IT</span><span className="font-bold text-text-primary">10%</span></div>
                  </div>
                </div>
                <div className="flex-1 bg-surface-secondary p-6 rounded-xl border border-surface-border">
                  {reportMetrics?.trendData && reportMetrics.trendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={reportMetrics.trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f6" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#8b8fa3' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: '#8b8fa3' }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} name="Revenue (₹ L)" />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <span className="text-text-muted font-medium">No trend data available</span>
                  )}
                </div>
              </div>

              <div className="absolute bottom-12 left-12 right-12 text-center text-xs text-text-muted border-t pt-4">
                This is a computer-generated summary report based on AI analysis of your financial data powered by CA Practice OS. Confidential.
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}