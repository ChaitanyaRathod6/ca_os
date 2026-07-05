import { useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatCard } from '../components/StatCard';
import { PuchoCard } from '../components/PuchoCard';
import { StatusBadge } from '../components/StatusBadge';
import { ComplianceHealthGauge } from '../components/shared/ComplianceHealthGauge';
import { Calendar, Users, Bell, AlertTriangle, FileText, BarChart3, Activity, ShieldCheck, RefreshCw, ArrowUpRight, CheckCircle2, Clock, TriangleAlert, FileUp, IndianRupee } from 'lucide-react';
import { Table } from 'antd';
import useAppStore from '../store/appStore';
import { getStatus, getDueDays } from '../utils/compliance';
import { formatIndianNumber, formatIndianCurrency } from '../utils/format';
import { cn } from '../utils/cn';
import { triggerQuickStatsRefresh } from '../utils/api';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const actionIconMap = {
  sent: ArrowUpRight,
  sent_dispatched: ArrowUpRight,
  filed: CheckCircle2,
  created: FileUp,
  client_added: FileUp,
  updated: Activity,
  escalated: TriangleAlert,
  auto_reminder: Bell,
  synced: RefreshCw,
  viewed: Users,
  draft_saved: FileUp,
  doc_requested: Bell,
  chase_sent: ArrowUpRight,
  invoice_generated: FileUp,
  recon_run: RefreshCw,
  report_sent: ArrowUpRight,
  ocr_submitted: FileUp,
};

const actionLabelMap = {
  sent: 'sent response for',
  sent_dispatched: 'dispatched response for',
  filed: 'filed',
  created: 'added new',
  client_added: 'onboarded',
  updated: 'updated',
  escalated: 'escalated',
  auto_reminder: 'reminded about',
  synced: 'synced',
  viewed: 'viewed',
  draft_saved: 'saved draft for',
  doc_requested: 'requested documents from',
  chase_sent: 'sent chase to',
  invoice_generated: 'generated invoice for',
  recon_run: 'ran GST recon for',
  report_sent: 'sent MIS report to',
  ocr_submitted: 'submitted invoice for OCR:',
};

const entityLabelMap = {
  notice_response: 'notice',
  notice: 'notice',
  client: 'client',
  report: 'report',
  settings: 'settings',
  return: 'return',
  document: 'document',
  invoice: 'invoice',
  gst_recon: 'GST recon',
  mis_report: 'MIS report',
};

function formatRelativeTime(ts) {
  const now = new Date();
  const then = new Date(ts);
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return then.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function OverviewPage() {
  const navigate = useNavigate();
  const clients = useAppStore((s) => s.clients);
  const staff = useAppStore((s) => s.staff);
  const complianceItems = useAppStore((s) => s.complianceItems);
  const notices = useAppStore((s) => s.notices);
  const documents = useAppStore((s) => s.documents);
  const systemHealth = useAppStore((s) => s.systemHealth);
  const firmBilling = useAppStore((s) => s.firmBilling);
  const gstReconRuns = useAppStore((s) => s.gstReconRuns);
  const auditLog = useAppStore((s) => s.auditLog);
  const refresh = useAppStore((s) => s.refresh);
  const loading = useAppStore((s) => s.loading);
  const [refreshing, setRefreshing] = useState(false);

  const deadlinesThisWeek = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    return complianceItems.filter(d => {
      if (d.status === 'filed') return false;
      const due = new Date(d.dueDate);
      due.setHours(0, 0, 0, 0);
      return due >= today && due <= nextWeek;
    }).length;
  }, [complianceItems]);

  const overdueCount = useMemo(() =>
    complianceItems.filter(d => getStatus(d) === 'overdue').length,
    [complianceItems]);

  const filedCount = useMemo(() =>
    complianceItems.filter(d => d.status === 'filed').length,
    [complianceItems]);

  const pendingCount = useMemo(() =>
    complianceItems.filter(d => d.status !== 'filed' && getStatus(d) !== 'overdue').length,
    [complianceItems]);

  const openNoticesCount = useMemo(() =>
    notices.filter(n => n.status !== 'sent' && n.status !== 'resolved').length,
    [notices]);

  const pendingDocumentsCount = useMemo(() =>
    documents.filter(d => d.status !== 'Received').length,
    [documents]);

  const urgentCompliance = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    return complianceItems
      .filter(d => {
        if (d.status === 'filed') return false;
        const due = new Date(d.dueDate);
        due.setHours(0, 0, 0, 0);
        return due <= nextWeek;
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 6);
  }, [complianceItems]);

  const recentActivity = useMemo(() =>
    [...auditLog].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 5),
    [auditLog]);

  const totalITCRisk = useMemo(() =>
    gstReconRuns.reduce((sum, r) => sum + (r.itc_at_risk || 0), 0),
    [gstReconRuns]);

  const assignedCount = useMemo(() =>
    clients.filter(c => c.assignedTo).length,
  [clients]);

  const unassignedCount = clients.length - assignedCount;

  const coveragePercent = clients.length > 0
    ? Math.round((assignedCount / clients.length) * 100)
    : 0;

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
      try {
        await triggerQuickStatsRefresh();
      } catch { /* remote trigger is optional */ }
      toast.success('Stats refreshed');
    } catch (e) {
      toast.error(e.message || 'Refresh failed');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const chartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const counts = Object.fromEntries(months.map(m => [m, 0]));
    if (gstReconRuns.length > 0) {
      gstReconRuns.forEach(run => {
        const dateStr = run.run_date || run.period || run.month;
        if (dateStr) {
          const d = new Date(dateStr);
          if (!isNaN(d.getTime())) {
            const monthIdx = d.getMonth();
            if (monthIdx >= 0 && monthIdx < 12) {
              counts[months[monthIdx]]++;
            }
          }
        }
      });
    }
    return months.map(name => ({ name, value: counts[name] }));
  }, [gstReconRuns]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
      </div>
    );
  }

  const totalReconRuns = chartData.reduce((s, d) => s + d.value, 0);

  const latestHealth = systemHealth[0];
  const currentPeriod = firmBilling.sort((a, b) => (b.period || '').localeCompare(a.period || ''))[0];
  const totalCredits = currentPeriod?.credits_total || 1000;
  const usedCredits = currentPeriod?.credits_used || 0;
  const creditPercent = totalCredits > 0 ? Math.round(Math.min((usedCredits / totalCredits) * 100, 100) * 10) / 10 : 0;
  const allSystemsOk = latestHealth?.all_ok === 'true' || latestHealth?.all_ok === true;

  const complianceColumns = [
    { title: 'Client', dataIndex: 'client', key: 'client', width: 180 },
    {
      title: 'Return', dataIndex: 'returnType', key: 'returnType', width: 130,
      render: (t) => <span className="text-text-primary font-medium">{t}</span>,
    },
    {
      title: 'Due', dataIndex: 'dueDate', key: 'dueDate', width: 100,
      render: (date, record) => {
        const days = getDueDays(record);
        const isOverdue = days < 0;
        return (
          <span className={cn('text-sm font-medium', isOverdue ? 'text-intent-danger-text' : 'text-intent-warning-text')}>
            {isOverdue ? `${Math.abs(days)}d ago` : `in ${days}d`}
          </span>
        );
      },
    },
    {
      title: 'Status', key: 'status', width: 100,
      render: (_, record) => <StatusBadge status={record.status} overdue={getDueDays(record) < 0} />,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <div className="flex items-center justify-between">
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-surface-border text-text-secondary hover:bg-surface-secondary hover:text-brand-600 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
          {refreshing ? 'Refreshing...' : 'Refresh Stats'}
        </button>
      </div>

      {/* COMPLIANCE HEALTH HERO */}
      <PuchoCard className="p-6">
        <ComplianceHealthGauge
          filed={filedCount}
          pending={pendingCount}
          overdue={overdueCount}
          total={complianceItems.length}
        />
      </PuchoCard>

      {/* KPI TILES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]" onClick={() => navigate('/compliance')}>
          <StatCard icon={Calendar} label="Deadlines This Week" value={deadlinesThisWeek} inverse color="brand" />
        </div>
        <div className="cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]" onClick={() => navigate('/compliance')}>
          <StatCard icon={AlertTriangle} label="Overdue Items" value={overdueCount} inverse color="red" />
        </div>
        <div className="cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]" onClick={() => navigate('/notices')}>
          <StatCard icon={Bell} label="Open Notices" value={openNoticesCount} color="amber" />
        </div>
        <div className="cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]" onClick={() => navigate('/documents')}>
          <StatCard icon={FileText} label="Pending Documents" value={pendingDocumentsCount} color="blue" />
        </div>
      </div>

      {/* MAIN CONTENT: Urgent Compliance + Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* URGENT COMPLIANCE TABLE */}
        <div className="lg:col-span-2">
          <PuchoCard className="p-0 overflow-hidden">
            <div
              className="p-5 border-b border-surface-border flex justify-between items-center cursor-pointer transition-colors hover:bg-surface-secondary"
              onClick={() => navigate('/compliance')}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-intent-danger-bg flex items-center justify-center">
                  <Clock className="w-4 h-4 text-intent-danger-text" strokeWidth={1.5} />
                </div>
                <h3 className="font-semibold text-text-primary">Urgent Compliance</h3>
              </div>
              <span className="text-sm text-brand-500 font-medium hover:text-brand-600 transition-colors">View All</span>
            </div>
            <Table
              dataSource={urgentCompliance}
              columns={complianceColumns}
              pagination={false}
              rowKey="id"
              className="px-5 pb-5 mt-4"
              rowClassName={(record) => getDueDays(record) < 0 ? 'row-overdue' : ''}
              onRow={() => ({
                onClick: () => navigate('/compliance'),
                className: 'cursor-pointer transition-all duration-150 hover:bg-brand-50/60',
              })}
            />
          </PuchoCard>
        </div>

        {/* ACTIVITY FEED + CREDIT USAGE */}
        <div className="space-y-6">
          {/* ACTIVITY FEED */}
          <PuchoCard className="p-0 overflow-hidden">
            <div className="p-5 border-b border-surface-border">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-text-tertiary" strokeWidth={1.5} />
                <h3 className="font-semibold text-text-primary">Recent Activity</h3>
              </div>
            </div>
            <div className="p-4 space-y-0.5">
              {recentActivity.length === 0 ? (
                <p className="text-sm text-text-muted text-center py-6">No recent activity</p>
              ) : (
                recentActivity.map((item) => {
                  const Icon = actionIconMap[item.action] || Activity;
                  const actionLabel = actionLabelMap[item.action] || item.action;
                  const entityLabel = entityLabelMap[item.entity_type] || item.entity_type;
                  const displayName = item.entity_name || entityLabel;
                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 px-2 py-2.5 rounded-lg hover:bg-surface-secondary transition-colors cursor-default"
                    >
                      <div className="w-7 h-7 rounded-lg bg-brand-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Icon className="w-3.5 h-3.5 text-brand-600" strokeWidth={1.5} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-text-primary leading-snug">
                          <span className="font-medium">{item.user}</span>{' '}
                          {actionLabel}{' '}
                          <span className="font-medium">{displayName}</span>
                        </p>
                        <p className="text-2xs text-text-tertiary mt-0.5">{formatRelativeTime(item.timestamp)}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </PuchoCard>

          {/* STAFF ASSIGNMENTS */}
          <PuchoCard
            className="cursor-pointer transition-all duration-300"
            onClick={() => navigate('/staff-assignments')}
          >
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-brand-500" strokeWidth={1.5} />
              <h3 className="font-semibold text-text-primary">Staff Assignments</h3>
            </div>
            <div className="flex items-baseline justify-between mb-2">
              <div>
                <span className="text-2xl font-bold tracking-tight text-text-primary">{assignedCount}</span>
                <span className="text-sm text-text-secondary"> / {clients.length}</span>
              </div>
              <span className={cn('text-sm font-medium', coveragePercent === 100 ? 'text-intent-success-text' : coveragePercent < 50 ? 'text-intent-danger-text' : 'text-intent-warning-text')}>
                {coveragePercent}% assigned
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden mb-2">
              <div
                className={cn('h-full rounded-full transition-all duration-700', coveragePercent === 100 ? 'bg-intent-success-text' : coveragePercent < 50 ? 'bg-intent-danger-text' : 'bg-intent-warning-text')}
                style={{ width: `${coveragePercent}%` }}
              />
            </div>
            {unassignedCount > 0 ? (
              <p className="text-2xs text-intent-danger-text">{unassignedCount} unassigned client{unassignedCount !== 1 ? 's' : ''}</p>
            ) : (
              <p className="text-2xs text-intent-success-text">All clients assigned</p>
            )}
          </PuchoCard>

          {/* CREDIT USAGE */}
          <PuchoCard
            className="cursor-pointer transition-all duration-300"
            onClick={() => navigate('/settings')}
          >
            <div className="flex items-center gap-2 mb-3">
              <IndianRupee className="w-4 h-4 text-brand-500" strokeWidth={1.5} />
              <h3 className="font-semibold text-text-primary">Credit Usage</h3>
            </div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <span className="text-2xl font-bold tracking-tight text-text-primary">{formatIndianNumber(usedCredits)}</span>
                <span className="text-sm text-text-tertiary ml-1">/ {formatIndianNumber(totalCredits)}</span>
              </div>
              <span className="text-sm font-medium text-text-tertiary">{formatIndianNumber(totalCredits - usedCredits)} left</span>
            </div>
            <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden mb-2">
              <div
                className={cn('h-full rounded-full transition-all duration-700 ease-smooth', creditPercent > 90 ? 'bg-intent-danger-text' : 'bg-brand-500')}
                style={{ width: `${creditPercent}%` }}
              />
            </div>
            <p className="text-2xs text-text-tertiary">{creditPercent}% of monthly credits used</p>
          </PuchoCard>
        </div>
      </div>

      {/* BOTTOM ROW: Chart + System Health + ITC Risk */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* GST RECON CHART */}
        <div className="lg:col-span-2">
          <PuchoCard>
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="w-4 h-4 text-brand-500" strokeWidth={1.5} />
              <h3 className="font-semibold text-text-primary">GST Recon Activity</h3>
            </div>
            <p className="text-xs text-text-tertiary mb-4">Monthly reconciliation runs</p>
            {totalReconRuns === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-text-muted space-y-2">
                <BarChart3 className="w-8 h-8" />
                <p className="text-xs">Run your first GST recon to see data</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} margin={{ top: 8, right: 0, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={1} />
                      <stop offset="100%" stopColor="#5833EF" stopOpacity={1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#8b8f97' }} axisLine={{ stroke: '#eaecf0' }} tickLine={false} dy={8} />
                  <YAxis tick={{ fontSize: 11, fill: '#8b8f97' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: '#f8f9fb', rx: 6 }}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #eaecf0', boxShadow: '0 8px 24px rgba(16,24,40,0.08)', fontSize: '12px', padding: '8px 12px' }}
                  />
                  <Bar dataKey="value" fill="url(#barGradient)" barSize={32} radius={[6, 6, 0, 0]} animationDuration={800} animationEasing="ease-out" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </PuchoCard>
        </div>

        {/* SYSTEM HEALTH + ITC RISK */}
        <div className="space-y-6">
          <PuchoCard
            className={cn('cursor-pointer transition-all duration-300', allSystemsOk ? 'bg-brand-50 border-brand-200' : 'bg-intent-danger-bg border-intent-danger-border')}
            onClick={() => navigate('/settings')}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', allSystemsOk ? 'bg-brand-100' : 'bg-white/40')}>
                  {allSystemsOk ? (
                    <ShieldCheck className="w-4 h-4 text-brand-600" strokeWidth={1.5} />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-intent-danger-text" strokeWidth={1.5} />
                  )}
                </div>
                <h3 className={cn('font-semibold', allSystemsOk ? 'text-brand-800' : 'text-intent-danger-text')}>
                  {allSystemsOk ? 'All Systems Go' : 'System Alert'}
                </h3>
              </div>
              <span className={cn('w-3 h-3 rounded-full ring-2 ring-offset-1', allSystemsOk ? 'bg-intent-success-text ring-brand-200 ring-offset-brand-50' : 'bg-intent-danger-text ring-red-300 ring-offset-red-50 animate-pulse-soft')} />
            </div>
            {latestHealth && (
              <div className={cn('text-xs space-y-1', allSystemsOk ? 'opacity-75' : 'opacity-90')}>
                <div>Tally: {latestHealth.tally_status}</div>
                <div>WhatsApp: {latestHealth.whatsapp_status}</div>
                <div>Gmail: {latestHealth.gmail_status}</div>
                <div>Sheets: {latestHealth.sheet_connections} connected</div>
              </div>
            )}
          </PuchoCard>

          <PuchoCard
            className={cn('cursor-pointer transition-all', totalITCRisk > 0 ? 'border-intent-danger-border bg-intent-danger-bg/30' : '')}
            onClick={() => navigate('/gst-recon')}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', totalITCRisk > 0 ? 'bg-intent-danger-bg' : 'bg-intent-success-bg')}>
                <AlertTriangle className={cn('w-4 h-4', totalITCRisk > 0 ? 'text-intent-danger-text' : 'text-intent-success-text')} strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-text-primary">ITC at Risk</h3>
                <p className={cn('text-lg font-bold tracking-tight', totalITCRisk > 0 ? 'text-intent-danger-text' : 'text-intent-success-text')}>
                  {formatIndianCurrency(totalITCRisk)}
                </p>
              </div>
            </div>
            <p className="text-2xs text-text-tertiary">
              {totalITCRisk > 0 ? 'Unmatched invoices across GST recon runs' : 'No unmatched invoices detected'}
            </p>
          </PuchoCard>
        </div>
      </div>
    </div>
  );
}