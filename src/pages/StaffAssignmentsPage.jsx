import { useState, useMemo } from 'react';
import { Table, Tag, Select } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { RoleBadge } from '../components/RoleBadge';
import { Users, UserPlus, Briefcase } from 'lucide-react';
import useAppStore from '../store/appStore';
import { toast } from 'sonner';

function formatStaffName(email) {
  if (!email) return '';
  return email.split('@')[0].split('.').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
}

export default function StaffAssignmentsPage() {
  const clients = useAppStore((s) => s.clients);
  const staff = useAppStore((s) => s.staff);
  const assignStaffToClient = useAppStore((s) => s.assignStaffToClient);
  const loading = useAppStore((s) => s.loading);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [pendingAssignments, setPendingAssignments] = useState({});

  const staffAssignments = useMemo(() => {
    return staff.map(s => ({
      ...s,
      clientCount: clients.filter(c => c.assignedTo === s.email).length,
    }));
  }, [staff, clients]);

  const unassignedClients = useMemo(() =>
    clients.filter(c => !c.assignedTo),
  [clients]);

  const filteredClients = useMemo(() => {
    if (!selectedStaff) return [];
    return clients.filter(c => c.assignedTo === selectedStaff);
  }, [clients, selectedStaff]);

  const clientColumns = [
    { title: 'Client Name', dataIndex: 'name', key: 'name' },
    { title: 'GSTIN', dataIndex: 'gstin', key: 'gstin' },
    { title: 'PAN', dataIndex: 'pan', key: 'pan' },
    {
      title: 'Services',
      dataIndex: 'services',
      key: 'services',
      render: (services, record) => (
        <div className="flex gap-1 flex-wrap">
          {services.map(s => <Tag color="purple" key={`svc-${record.id}-${s}`}>{s?.toUpperCase() ?? ''}</Tag>)}
        </div>
      )
    },
    {
      title: 'Reassign',
      key: 'reassign',
      render: (_, record) => {
        const selected = pendingAssignments[record.id];
        return (
          <div className="flex items-center gap-2">
            <Select
              size="small"
              placeholder="Reassign"
              value={selected !== undefined ? selected : (record.assignedTo || undefined)}
              onChange={(value) => setPendingAssignments(prev => ({ ...prev, [record.id]: value }))}
              allowClear
              className="w-36"
              options={staff.map(s => ({ label: formatStaffName(s.email), value: s.email }))}
            />
            {selected !== undefined && (
              <PuchoButton
                size="small"
                onClick={async () => {
                  try {
                    await assignStaffToClient(record.id, selected);
                    toast.success(`${record.name} reassigned to ${formatStaffName(selected)}`);
                  } catch {
                    toast.error('Failed to reassign');
                  }
                  setPendingAssignments(prev => { const n = { ...prev }; delete n[record.id]; return n; });
                }}
              >
                Assign
              </PuchoButton>
            )}
          </div>
        );
      }
    },
  ];


  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
    </div>
  );

  const staffColorMap = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b'];

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {staffAssignments.map((s, i) => (
          <PuchoCard
            key={s.email}
            active={selectedStaff === s.email}
            onClick={() => setSelectedStaff(selectedStaff === s.email ? null : s.email)}
            className="cursor-pointer overflow-hidden relative"
          >
            <div className="flex items-start justify-between">
               <div>
                 <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                   style={{ backgroundColor: staffColorMap[i % staffColorMap.length] }}>
                   {formatStaffName(s.email).split(' ').map(n => n[0]).join('')}
                 </div>
                 <h4 className="font-semibold mt-3">{formatStaffName(s.email)}</h4>
                 <p className="text-xs text-text-secondary truncate max-w-[180px]">{s.email}</p>
               </div>
             </div>
             <RoleBadge role={s.role} className="absolute top-4 right-4" />
            <div className="mt-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-text-muted" />
              <span className="text-2xl font-bold text-text-primary">{s.clientCount}</span>
              <span className="text-xs text-text-secondary">clients</span>
            </div>
          </PuchoCard>
        ))}
      </div>

      {selectedStaff && (
        <>
          <PuchoCard className="p-0 overflow-hidden">
            <div className="p-5 border-b border-surface-border flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg">{formatStaffName(selectedStaff)}&apos;s Clients</h3>
                <p className="text-text-tertiary text-xs mt-1">{filteredClients.length} client{filteredClients.length !== 1 ? 's' : ''} assigned</p>
              </div>
              <Select
                placeholder="Assign to"
                value={selectedStaff}
                onChange={setSelectedStaff}
                className="w-48"
                options={staff.map(s => ({ label: formatStaffName(s.email), value: s.email }))}
              />
            </div>
            {filteredClients.length > 0 ? (
              <Table
                columns={clientColumns}
                dataSource={filteredClients}
                rowKey="id"
                pagination={{ pageSize: 10 }}
                scroll={{ x: 'max-content' }}
              />
            ) : (
              <div className="p-10 text-center text-text-muted">
                <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No clients assigned to this staff member yet.</p>
              </div>
            )}
          </PuchoCard>
        </>
      )}

      <PuchoCard className="p-0 overflow-hidden">
        <div className="p-5 border-b border-surface-border flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-lg">Unassigned Clients</h3>
            <p className="text-text-tertiary text-xs mt-1">{unassignedClients.length} client{unassignedClients.length !== 1 ? 's' : ''} without assigned staff</p>
          </div>
          {unassignedClients.length > 0 && (
            <Select
              placeholder="Bulk assign staff"
              onChange={(value) => setSelectedStaff(value)}
              className="w-48"
              options={staff.map(s => ({ label: formatStaffName(s.email), value: s.email }))}
            />
          )}
        </div>
        {unassignedClients.length > 0 ? (
          <Table
            columns={[
              { title: 'Client Name', dataIndex: 'name', key: 'name' },
              { title: 'GSTIN', dataIndex: 'gstin', key: 'gstin' },
              { title: 'PAN', dataIndex: 'pan', key: 'pan' },
              {
                title: 'Services',
                dataIndex: 'services',
                key: 'services',
                render: (services, record) => (
                  <div className="flex gap-1 flex-wrap">
{services.map(s => <Tag color="purple" key={`svc-${record.id}-${s}`}>{s?.toUpperCase() ?? ''}</Tag>)}
                  </div>
                )
              },
              {
                 title: 'Assign To',
                 key: 'assign',
                 render: (_, record) => {
                   const selected = pendingAssignments[record.id];
                   return (
                     <div className="flex items-center gap-2">
                       <Select
                         size="small"
                         placeholder="Assign staff"
                         value={selected || undefined}
                         onChange={(value) => setPendingAssignments(prev => ({ ...prev, [record.id]: value }))}
                         allowClear
                         className="w-36"
                         options={staff.map(s => ({ label: formatStaffName(s.email), value: s.email }))}
                       />
                       {selected && (
                         <PuchoButton
                           size="small"
                           onClick={async () => {
                             try {
                               await assignStaffToClient(record.id, selected);
                               toast.success(`${record.name} assigned to ${formatStaffName(selected)}`);
                             } catch {
                               toast.error('Failed to assign');
                             }
                             setPendingAssignments(prev => { const n = { ...prev }; delete n[record.id]; return n; });
                           }}
                         >
                           Assign
                         </PuchoButton>
                       )}
                     </div>
                   );
                 }
               },
            ]}
            dataSource={unassignedClients}
            rowKey="id"
            pagination={{ pageSize: 10 }}
            scroll={{ x: 'max-content' }}
          />
        ) : (
          <div className="p-10 text-center text-text-muted">
            <CheckIcon className="w-12 h-12 mx-auto mb-3 text-success-500 opacity-30" />
            <p>All clients are assigned. Great job!</p>
          </div>
        )}
      </PuchoCard>
    </div>
  );
}

function CheckIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}