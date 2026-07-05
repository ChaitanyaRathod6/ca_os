import { useState, useMemo } from 'react';
import { Spin, Modal, Tag } from 'antd';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { Bell, AlertCircle, FileText } from 'lucide-react';
import useAppStore from '../store/appStore';
import { triggerRegulatoryBroadcast, triggerRegulatoryImpactAnalysis, fetchAnalysisReport } from '../utils/api';
import { toast } from 'sonner';

function getCategory(tag) {
  const norm = (tag || '').trim().toLowerCase();
  const map = { gst: 'gst', 'direct tax': 'direct-tax', mca: 'mca' };
  return map[norm] || 'other';
}

function computeAffected(tag, clients) {
  const rules = {
    'GST':         c => c.services?.includes('gst'),
    'Direct Tax':  c => c.services?.includes('itr') || c.services?.includes('tds'),
    'MCA':         c => c.services?.includes('roc'),
    'SEBI':        c => c.services?.includes('audit'),
    'FEMA':        c => c.services?.includes('audit'),
    'RBI':         c => c.services?.includes('audit'),
    'Customs':     c => c.services?.includes('gst'),
    'Labour Law':  c => c.services?.includes('roc'),
  };
  const rule = rules[tag];
  if (!rule) return { count: 0, names: [] };
  const matched = clients.filter(rule);
  return { count: matched.length, names: matched.map(c => c.name) };
}

const TAG_COLORS = {
  GST: 'blue',
  'Direct Tax': 'green',
  MCA: 'orange',
  SEBI: 'purple',
  FEMA: 'cyan',
  RBI: 'red',
  Customs: 'geekblue',
  'Labour Law': 'magenta',
};

export default function UpdatesPage() {
  const updates = useAppStore((s) => s.regulatoryUpdates);
  const clients = useAppStore((s) => s.clients);
  const loading = useAppStore((s) => s.loading);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [notifyTarget, setNotifyTarget] = useState(null);
  const [notificationLog, setNotificationLog] = useState([]);
  const [broadcasting, setBroadcasting] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [analysisModal, setAnalysisModal] = useState(null);

  if (loading) return <div className="flex justify-center items-center h-64"><Spin size="large" /></div>;

  const filteredUpdates = useMemo(() => {
    const filtered = categoryFilter === 'all'
      ? updates
      : updates.filter(u => getCategory(u.tag) === categoryFilter);
    const seen = new Set();
    return filtered.filter(u => {
      if (seen.has(u.id)) return false;
      seen.add(u.id);
      return true;
    });
  }, [updates, categoryFilter]);

  const handleNotifyConfirm = async () => {
    if (!notifyTarget) return;
    setBroadcasting(true);
    const { count, names } = computeAffected(notifyTarget.tag, clients);
    const affectedClientIds = clients.filter(c => {
      const rules = {
        'GST': c => c.services?.includes('gst'),
        'Direct Tax': c => c.services?.includes('itr') || c.services?.includes('tds'),
        'MCA': c => c.services?.includes('roc'),
      };
      const rule = rules[notifyTarget.tag];
      return rule ? rule(c) : false;
    }).map(c => c.id);

    try {
      await triggerRegulatoryBroadcast(notifyTarget.id, affectedClientIds);
      const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      const entry = {
        id: `nl${Date.now()}`,
        updateId: notifyTarget.id,
        updateTitle: notifyTarget.title,
        affected: count,
        clients: names.join(', ') || `${count} clients`,
        timestamp: now,
        method: 'Email + WhatsApp',
      };
      setNotificationLog(prev => [entry, ...prev]);
      toast.success(`Notified ${count} clients via Email & WhatsApp`);
    } catch (e) {
      toast.error(e.message || 'Broadcast failed');
    } finally {
      setBroadcasting(false);
      setNotifyTarget(null);
    }
  };

  const handleAnalyze = async (update) => {
    setAnalyzingId(update.id);
    try {
      await triggerRegulatoryImpactAnalysis({ update_id: update.id });
      const data = await fetchAnalysisReport(update.id);
      if (data.found && data.report) {
        setAnalysisModal({ update, report: data.report, filename: data.filename });
        toast.success('Analysis complete — review below');
      } else {
        toast.error('Analysis timed out — try again');
      }
    } catch (e) {
      toast.error(e.message || 'Analysis failed');
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 flex-wrap">
        {[
          { label: 'All', value: 'all' },
          { label: 'GST', value: 'gst' },
          { label: 'Direct Tax', value: 'direct-tax' },
          { label: 'MCA', value: 'mca' },
          { label: 'Other', value: 'other' },
        ].map(tab => {
          const count = tab.value === 'all'
            ? updates.length
            : updates.filter(u => getCategory(u.tag) === tab.value).length;
          return (
            <button
              key={tab.value}
              onClick={() => setCategoryFilter(tab.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${categoryFilter === tab.value ? 'bg-brand-500 text-white' : 'bg-surface-secondary text-text-secondary hover:bg-surface-border'}`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {filteredUpdates.length === 0 && (
          <div className="text-center py-12 text-text-tertiary">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">{categoryFilter === 'all' ? 'No regulatory updates available' : `No updates in ${categoryFilter === 'direct-tax' ? 'Direct Tax' : categoryFilter.toUpperCase()} category`}</p>
            <p className="text-sm mt-1">Updates will appear here once data is synced from Google Sheets</p>
          </div>
        )}
        {filteredUpdates.map(update => (
          <PuchoCard key={update.id} className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Tag color={TAG_COLORS[update.tag] || 'default'}>
                  {update.tag || 'Uncategorized'}
                </Tag>
                <span className="text-xs text-text-tertiary">{update.date}</span>
              </div>
              <h3 className="font-semibold text-lg text-text-primary">{update.title}</h3>
              <p className="text-sm text-text-secondary mt-1 leading-relaxed">{update.summary}</p>
              {update.referenceNo && (
                <span className="inline-flex items-center gap-1 mt-2 text-xs text-text-tertiary font-medium">
                  <FileText className="w-3 h-3" />
                  {update.source && `${update.source} — `}{update.referenceNo}
                </span>
              )}
            </div>
            <div className="flex-shrink-0 flex items-center gap-2">
              <PuchoButton variant="secondary" icon={Bell} onClick={() => setNotifyTarget(update)}>
                Notify {computeAffected(update.tag, clients).count} Clients
              </PuchoButton>
              <PuchoButton variant="outline" icon={FileText} loading={analyzingId === update.id} onClick={() => handleAnalyze(update)}>
                Analyze Impact
              </PuchoButton>
            </div>
          </PuchoCard>
        ))}
      </div>

      {notificationLog.length > 0 && (
        <div className="mt-8">
          <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            Notification Audit Trail
          </h3>
          <PuchoCard className="p-0 overflow-hidden">
            <div className="divide-y divide-surface-border">
              {notificationLog.map(entry => (
                <div key={entry.id} className="px-4 py-3 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-text-primary">{entry.updateTitle}</span>
                    <span className="text-text-tertiary ml-2">— {entry.affected} clients</span>
                  </div>
                  <span className="text-xs text-text-muted">{entry.timestamp}</span>
                </div>
              ))}
            </div>
          </PuchoCard>
        </div>
      )}

      <Modal
        title="Broadcast Notification Preview"
        open={!!notifyTarget}
        onCancel={() => setNotifyTarget(null)}
        onOk={handleNotifyConfirm}
        okText="Confirm & Send"
        confirmLoading={broadcasting}
        width={560}
      >
        {notifyTarget && (() => {
              const { count, names } = computeAffected(notifyTarget.tag, clients);
              return (
          <div className="space-y-4 mt-2">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
              This will send an Email + WhatsApp broadcast to <strong>{count} clients</strong>{count === 0 && ' — no clients match this regulation'}.
            </div>

            {names.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-text-secondary uppercase mb-1">Affected Clients</p>
                <div className="bg-surface-secondary border border-surface-border rounded-lg p-3 text-xs text-text-primary leading-relaxed">
                  {names.join(', ')}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-text-secondary uppercase mb-1">Message Preview</p>
              <div className="bg-surface-secondary border border-surface-border rounded-lg p-4 text-sm text-text-primary space-y-2">
                <p className="font-semibold">Regulatory Update: {notifyTarget.title}</p>
                <p>{notifyTarget.summary}</p>
                {notifyTarget.referenceNo && (
                  <p className="text-text-tertiary text-xs">Source: {notifyTarget.source} — {notifyTarget.referenceNo}</p>
                )}
                <div className="border-t border-surface-border pt-2 mt-2 text-xs text-text-muted">
                  <p>Sent via CA Practice OS | Delivery: Email + WhatsApp</p>
                  <p>To: {count} affected clients</p>
                </div>
              </div>
            </div>
          </div>
              );
            })()}
      </Modal>

      <Modal
        title={analysisModal ? `Impact Analysis: ${analysisModal.update.title}` : ''}
        open={!!analysisModal}
        onCancel={() => setAnalysisModal(null)}
        footer={[
          <PuchoButton key="close" variant="secondary" onClick={() => setAnalysisModal(null)}>Close</PuchoButton>,
          <PuchoButton key="broadcast" variant="primary" icon={Bell} onClick={() => {
            const target = analysisModal.update;
            setAnalysisModal(null);
            setNotifyTarget(target);
          }}>Proceed to Notify</PuchoButton>,
        ]}
        width={700}
      >
        {analysisModal && (
          <div className="space-y-3 mt-2">
            <div className="text-xs text-text-tertiary">
              Saved to Drive: <span className="font-mono">{analysisModal.filename}</span>
            </div>
            <pre className="text-xs whitespace-pre-wrap bg-surface-secondary p-4 rounded-lg max-h-96 overflow-auto">
              {analysisModal.report}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
}