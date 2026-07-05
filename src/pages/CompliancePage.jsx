import { useState, useMemo } from 'react';
import { Table, Tag, Segmented, Drawer, Timeline, Calendar as AntCalendar, Badge, Select, Input } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { Play, Clock, CheckCircle, AlertCircle, AlertTriangle, Search } from 'lucide-react';
import { ErrorBoundary } from 'react-error-boundary';
import useAppStore from '../store/appStore';
import { getStatus, getDueDays } from '../utils/compliance';
import { triggerComplianceReminder, triggerComplianceRemindAll, triggerComplianceFile } from '../utils/api';
import { toast } from 'sonner';

export default function CompliancePage() {
  const [view, setView] = useState('List');
  const [selectedTask, setSelectedTask] = useState(null);
  const [ownerFilter, setOwnerFilter] = useState(null);
  const [typeFilter, setTypeFilter] = useState(null);
  const [searchText, setSearchText] = useState('');
const complianceDeadlines = useAppStore((s) => s.complianceItems);
const clients = useAppStore((s) => s.clients);
const loading = useAppStore((s) => s.loading);
const updateComplianceItem = useAppStore((s) => s.updateComplianceItem);
const addAuditLog = useAppStore((s) => s.addAuditLog);

const [processing, setProcessing] = useState(false);

  const owners = useMemo(() => [...new Set(clients.map(c => c.assignedTo).filter(Boolean))].sort(), [clients]);
  const returnTypes = useMemo(() => [...new Set(complianceDeadlines.map(d => d.returnType))].sort(), [complianceDeadlines]);

  const filteredData = useMemo(() => {
    return complianceDeadlines.filter(d => {
      if (ownerFilter) {
        const client = clients.find(c => c.name === d.client);
        if (!client || client.assignedTo !== ownerFilter) return false;
      }
      if (typeFilter && d.returnType !== typeFilter) return false;
      if (searchText && !(d.client ?? '').toLowerCase().includes(searchText.toLowerCase()) && !(d.returnType ?? '').toLowerCase().includes(searchText.toLowerCase())) return false;
      return true;
    });
  }, [complianceDeadlines, ownerFilter, typeFilter, searchText]);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
    </div>
  );

  const handleMarkFiled = async (record) => {
    setProcessing(true);
    const today = new Date().toISOString().split('T')[0];
    try {
      await triggerComplianceFile({ id: record.id, client: record.client, returnType: record.returnType, filedDate: today });
      updateComplianceItem(record.id, { status: 'filed' });
      if (selectedTask?.id === record.id) setSelectedTask({ ...record, status: 'filed' });
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'filed_return',
        entity_type: 'compliance',
        entity_name: `${record.returnType} — ${record.client}`,
        user: 'CA',
      });
      toast.success(`${record.returnType} for ${record.client} marked as filed`);
    } catch (e) {
      toast.error(e.message || 'Failed to mark as filed');
    } finally {
      setProcessing(false);
    }
  };

  const handleSendReminder = async (record) => {
    setProcessing(true);
    try {
      await triggerComplianceReminder({ id: record.id, client: record.client, returnType: record.returnType, dueDate: record.dueDate });
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'sent_reminder',
        entity_type: 'compliance',
        entity_name: `${record.returnType} — ${record.client}`,
        user: 'CA',
      });
      toast.success(`Reminder sent to ${record.client} for ${record.returnType}`, {
        action: { label: 'Undo', onClick: () => toast.info(`Reminder to ${record.client} undone`) },
        duration: 6000,
      });
    } catch (e) {
      toast.error(e.message || 'Failed to send reminder');
    } finally {
      setProcessing(false);
    }
  };

  const handleRunReminders = async () => {
    setProcessing(true);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const pending = complianceDeadlines.filter(d => {
      if (d.status === 'filed') return false;
      const due = new Date(d.dueDate);
      due.setHours(0, 0, 0, 0);
      return due <= nextWeek;
    });
    if (pending.length === 0) {
      toast.info('No pending returns in the upcoming week');
      setProcessing(false);
      return;
    }
    try {
      await triggerComplianceRemindAll({ items: pending.map(p => ({ id: p.id, client: p.client, returnType: p.returnType, dueDate: p.dueDate })) });
      addAuditLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        action: 'sent_bulk_reminders',
        entity_type: 'compliance',
        entity_name: `${pending.length} client(s)`,
        user: 'CA',
      });
      toast.success(`Reminders sent to ${pending.length} client(s)`);
    } catch (e) {
      toast.error(e.message || 'Failed to send reminders');
    } finally {
      setProcessing(false);
    }
  };

  const columns = [
    { title: 'Client Name', dataIndex: 'client', key: 'client', sorter: (a, b) => a.client.localeCompare(b.client) },
    { title: 'Return Type', dataIndex: 'returnType', key: 'returnType' },
    { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate', sorter: (a, b) => new Date(a.dueDate) - new Date(b.dueDate) },
    {
      title: 'Due In',
      key: 'urgency',
      sorter: (a, b) => getDueDays(a) - getDueDays(b),
      render: (_, item) => {
        if (item.status === 'filed') return <span className="text-intent-success-text font-medium text-xs">Filed</span>;
        const days = getDueDays(item);
        if (days < 0) return <span className="text-intent-danger-text font-semibold text-xs">{Math.abs(days)}d overdue</span>;
        if (days === 0) return <span className="text-intent-warning-text font-semibold text-xs">Due today</span>;
        if (days <= 3) return <span className="text-intent-warning-text font-medium text-xs">{days}d remaining</span>;
        return <span className="text-text-tertiary text-xs">{days}d remaining</span>;
      }
    },
    {
      title: 'Status',
      key: 'status',
      sorter: (a, b) => {
        const statusOrder = { overdue: 0, pending: 1, filed: 2 };
        return statusOrder[getStatus(a)] - statusOrder[getStatus(b)];
      },
      render: (_, item) => {
        const status = getStatus(item);
        return (
          <Tag color={status === 'filed' ? 'success' : status === 'overdue' ? 'error' : 'warning'}>
            {status.toUpperCase()}
          </Tag>
        );
      }
    },
    {
      title: 'Assigned To',
      key: 'assignedTo',
      render: (_, item) => {
        const client = clients.find(c => c.name === item.client);
        const email = client?.assignedTo;
        if (!email) return <Tag color="default">Unassigned</Tag>;
        const name = email.split('@')[0].split('.').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
        return <Tag color="blue">{name}</Tag>;
      }
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        record.status !== 'filed' ? <a className="text-brand-500 font-medium hover:underline" onClick={(e) => { e.stopPropagation(); setSelectedTask(record); }}>Mark Filed</a> : null
      )
    }
  ];

  const cellRender = (current, info) => {
    if (info.type === 'date') {
      const dateStr = current.format('YYYY-MM-DD');
      const listData = complianceDeadlines.filter(item => item.dueDate === dateStr);

      return (
        <ul className="m-0 p-0 list-none overflow-hidden h-full">
          {listData.map((item) => {
            const status = getStatus(item);
            return (
              <li
                key={`cal-${item.id}`}
                onClick={(e) => { e.stopPropagation(); setSelectedTask(item); }}
                className={`cursor-pointer hover:bg-surface-secondary rounded px-1 truncate mb-0.5 ${
                  status === 'overdue' ? 'bg-intent-danger-bg text-intent-danger-text font-semibold border-l-4 border-intent-danger-text' :
                  status === 'pending' ? 'bg-intent-warning-bg/50' : 'bg-intent-success-bg/50'
                }`}
              >
                <Badge
                  status={status === 'filed' ? 'success' : status === 'overdue' ? 'error' : 'warning'}
                  text={<span className="text-[10px] text-text-secondary font-medium">{item.client.substring(0, 8)}.. {item.returnType}</span>}
                />
              </li>
            );
          })}
        </ul>
      );
    }
    return info.originNode;
  };

  const selectedStatus = selectedTask ? getStatus(selectedTask) : null;
  const selectedDueDays = selectedTask ? getDueDays(selectedTask) : null;

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      <div className="flex justify-between items-center flex-wrap gap-3">
        {/* ADDED: Search bar — filters table rows by client name / return type in real time */}
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <Input
            placeholder="Search by client or return type..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9 rounded-full h-10 border-surface-border hover:border-brand-200 focus:border-brand-300"
          />
        </div>
        <div className="flex gap-3 items-center flex-wrap">
          <Segmented options={['List', 'Calendar']} value={view} onChange={setView} className="h-9 p-1" />
          <Select
            placeholder="Assigned To"
            allowClear
            value={ownerFilter}
            onChange={setOwnerFilter}
            className="w-36 h-9"
            options={owners.map(o => ({ label: o.split('@')[0].split('.').map(w => w[0].toUpperCase() + w.slice(1)).join(' '), value: o }))}
          />
          <Select
            placeholder="Return Type"
            allowClear
            value={typeFilter}
            onChange={setTypeFilter}
            className="w-40 h-9"
            options={returnTypes.map(r => ({ label: r, value: r }))}
          />
          <PuchoButton icon={Play} onClick={handleRunReminders} loading={processing}>Run Reminders Now</PuchoButton>
        </div>
      </div>

      <PuchoCard className="p-0 overflow-hidden">
        {view === 'List' ? (
          <Table
            columns={columns}
            dataSource={filteredData}
            rowKey="id"
            pagination={{ pageSize: 10 }}
            onRow={(record) => ({
              onClick: () => setSelectedTask(record),
              className: 'cursor-pointer hover:bg-surface-secondary transition-colors'
            })}
          />
        ) : (
          <ErrorBoundary fallbackRender={({ error }) => (
            <div className="p-12 flex flex-col items-center justify-center text-center">
              <AlertTriangle className="w-8 h-8 text-intent-danger-text mb-3" />
              <p className="font-medium text-text-primary mb-1">Calendar failed to load</p>
              <p className="text-xs text-text-secondary">{error.message}</p>
            </div>
          )}>
            <div className="p-4 min-h-[600px]">
              <AntCalendar cellRender={cellRender} />
            </div>
          </ErrorBoundary>
        )}
      </PuchoCard>

      <Drawer
        title={<span className="font-bold text-xl">Compliance Details</span>}
        placement="right"
        onClose={() => setSelectedTask(null)}
        open={!!selectedTask}
        width={400}
      >
        {selectedTask && selectedStatus && (
          <div className="space-y-6">
            <div className="bg-surface-secondary p-5 rounded-xl border border-surface-border">
              <h2 className="text-lg font-bold text-text-primary mb-1">{selectedTask.returnType}</h2>
              <p className="text-text-secondary text-sm">{selectedTask.client}</p>

              <div className="mt-4 flex gap-4">
                <div className="flex-1">
                  <div className="text-xs text-text-tertiary uppercase tracking-wider mb-1">Due Date</div>
                  <div className="font-semibold text-text-primary">{selectedTask.dueDate}</div>
                </div>
                <div className="flex-1">
                  <div className="text-xs text-text-tertiary uppercase tracking-wider mb-1">Status</div>
                  <Tag color={selectedStatus === 'filed' ? 'success' : selectedStatus === 'overdue' ? 'error' : 'warning'}>
                    {selectedStatus.toUpperCase()}
                  </Tag>
                </div>
              </div>

              {selectedStatus !== 'filed' && (
                <div className="mt-3">
                  {selectedDueDays < 0
                    ? <p className="text-sm text-intent-danger-text font-medium">{Math.abs(selectedDueDays)} days overdue</p>
                    : selectedDueDays === 0
                      ? <p className="text-sm text-intent-warning-text font-medium">Due today</p>
                      : <p className="text-sm text-text-secondary">{selectedDueDays} days remaining</p>
                  }
                </div>
              )}
            </div>

            <div>
              <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Task Timeline</h4>
              <Timeline
                items={[
                  {
                    color: 'green',
                    dot: <CheckCircle className="w-4 h-4 text-intent-success-text" />,
                    children: 'Task Created & Assigned to ' + selectedTask.owner,
                  },
                  {
                    color: selectedStatus === 'filed' ? 'green' : 'blue',
                    dot: selectedStatus === 'filed' ? <CheckCircle className="w-4 h-4 text-intent-success-text" /> : <Clock className="w-4 h-4 text-brand-500" />,
                    children: (
                      <div>
                        <p className="font-medium text-sm">Data Collection & Prep</p>
                        <p className="text-xs text-text-secondary mt-1">{selectedTask.notes}</p>
                      </div>
                    ),
                  },
                  {
                    color: selectedStatus === 'filed' ? 'green' : 'gray',
                    dot: selectedStatus === 'filed' ? <CheckCircle className="w-4 h-4 text-intent-success-text" /> : <AlertCircle className="w-4 h-4 text-text-muted" />,
                    children: selectedStatus === 'filed' ? 'Return Filed' : 'Filing Pending',
                  },
                ]}
              />
            </div>

            {selectedStatus !== 'filed' && (
              <div className="mt-6 flex flex-col gap-2 pt-4 border-t border-surface-border">
                <PuchoButton className="w-full" onClick={() => handleMarkFiled(selectedTask)} loading={processing}>Mark as Filed</PuchoButton>
                <PuchoButton variant="secondary" className="w-full" onClick={() => handleSendReminder(selectedTask)} loading={processing}>Send Client Reminder</PuchoButton>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}