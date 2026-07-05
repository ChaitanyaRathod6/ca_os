import { useMemo } from 'react';
import { Wifi, WifiOff, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import useAppStore from '../../store/appStore';
import { cn } from '../../utils/cn';

const statusIcon = (status, healthyStates, degradedStates, downStates) => {
  const s = String(status || '').toLowerCase();
  if (healthyStates.some(h => s.includes(h))) return <CheckCircle2 className="w-3 h-3 text-intent-success-text" />;
  if (degradedStates.some(d => s.includes(d))) return <AlertTriangle className="w-3 h-3 text-intent-warning-text" />;
  if (downStates.some(d => s.includes(d))) return <XCircle className="w-3 h-3 text-intent-danger-text" />;
  return <XCircle className="w-3 h-3 text-slate-300" />;
};

export default function ConnectionAlert() {
  const systemHealth = useAppStore((s) => s.systemHealth);
  const dataSources = useAppStore((s) => s.dataSources);
  const loading = useAppStore((s) => s.loading);

  const latest = useMemo(() => systemHealth?.[0], [systemHealth]);

  const supabaseConnected = useMemo(() => {
    if (!dataSources || Object.keys(dataSources).length === 0) return null;
    return Object.values(dataSources).some(v => v === 'supabase');
  }, [dataSources]);

  const liveCount = useMemo(() => {
    if (!dataSources) return 0;
    return Object.values(dataSources).filter(v => v === 'supabase').length;
  }, [dataSources]);

  const totalSources = useMemo(() => dataSources ? Object.keys(dataSources).length : 0, [dataSources]);

  if (loading) return null;

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 text-2xs font-medium rounded-full border',
        supabaseConnected === null ? 'bg-surface-secondary border-surface-border text-text-muted' :
        supabaseConnected ? 'bg-intent-success-bg border-intent-success-border text-intent-success-text' :
        'bg-intent-danger-bg border-intent-danger-border text-intent-danger-text'
      )}>
        {supabaseConnected === null ? (
          <Wifi className="w-3 h-3" />
        ) : supabaseConnected ? (
          <Wifi className="w-3 h-3" />
        ) : (
          <WifiOff className="w-3 h-3" />
        )}
        {supabaseConnected === null ? 'Connecting...' : supabaseConnected ? `Supabase Live (${liveCount}/${totalSources})` : 'Demo Mode'}
      </div>

      {latest && (
        <>
          <div className="inline-flex items-center gap-1.5 px-2 py-1 text-2xs font-medium rounded-full bg-surface-secondary text-text-secondary">
            {statusIcon(
              latest.tally_status,
              ['connected', 'online', 'ok', 'active', 'healthy'],
              ['slow', 'partial'],
              ['disconnected', 'offline', 'down', 'error', 'failed']
            )}
            Tally: {latest.tally_status || 'Unknown'}
          </div>
          <div className="inline-flex items-center gap-1.5 px-2 py-1 text-2xs font-medium rounded-full bg-surface-secondary text-text-secondary">
            {statusIcon(
              latest.whatsapp_status,
              ['connected', 'online', 'ok', 'active', 'healthy'],
              ['slow', 'partial'],
              ['disconnected', 'offline', 'down', 'error', 'failed']
            )}
            WhatsApp: {latest.whatsapp_status || 'Unknown'}
          </div>
        </>
      )}
    </div>
  );
}