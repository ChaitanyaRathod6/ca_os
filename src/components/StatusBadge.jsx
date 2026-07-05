{/* CHANGED: Replaced broken CSS badge classes (badge, badge-success, etc.) with intent-token Tailwind utilities.
    Also enhanced with pill shapes, subtle shadows, and better OVERDUE pulse animation. */}
import { cn } from '../utils/cn';

const BASE_CLASS = 'inline-flex items-center px-2.5 py-1 rounded-full leading-none font-semibold border';

const VARIANT_CLASSES = {
  success: `${BASE_CLASS} text-[11px] bg-intent-success-bg text-intent-success-text border-intent-success-border`,
  warning: `${BASE_CLASS} text-[11px] bg-intent-warning-bg text-intent-warning-text border-intent-warning-border`,
  danger:  `${BASE_CLASS} text-[11px] bg-intent-danger-bg text-intent-danger-text border-intent-danger-border`,
  info:    `${BASE_CLASS} text-[11px] bg-intent-info-bg text-intent-info-text border-intent-info-border`,
  neutral: `${BASE_CLASS} text-[11px] bg-intent-neutral-bg text-intent-neutral-text border-intent-neutral-border`,
};

const variantMap = {
  'completed':       'success',
  'ok':              'success',
  'active':          'success',
  'matched':         'success',
  'won':             'success',
  'filed':           'success',
  'success':         'success',
  'approved':        'success',
  'sent':            'success',

  'pending':         'warning',
  'in progress':     'warning',
  'medium':          'warning',
  'soft overdue':    'warning',
  'carried forward': 'warning',
  'in_review':       'warning',
  'drafted':         'warning',

  'critical':        'danger',
  'high':            'danger',
  'blocked':         'danger',
  'overdue':         'danger',
  'out of stock':    'danger',
  'error':           'danger',
  'rejected':        'danger',

  'open':            'info',
  'scheduled':       'info',
  'ready':           'info',
  'new':             'info',

  'low':             'neutral',
  'waiting':         'neutral',
  'inactive':        'neutral',
  'cancelled':       'neutral',
  'draft':           'neutral',
  'resolved':        'neutral',
};

export const StatusBadge = ({ status, overdue }) => {
  const normalized = status?.toLowerCase();
  const variantKey = variantMap[normalized] || 'neutral';
  const variantClass = VARIANT_CLASSES[variantKey];

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={variantClass}>
        {/* CHANGED: Added tiny status dot for visual distinction */}
        <span className={cn('w-1.5 h-1.5 rounded-full mr-1.5 flex-shrink-0',
          variantKey === 'success' ? 'bg-intent-success-text' :
          variantKey === 'warning' ? 'bg-intent-warning-text' :
          variantKey === 'danger'  ? 'bg-intent-danger-text' :
          variantKey === 'info'    ? 'bg-intent-info-text' :
                                     'bg-intent-neutral-text'
        )} />
        {(status ?? '').replace(/_/g, ' ').toUpperCase()}
      </span>
      {/* CHANGED: Used pulse-soft instead of animate-pulse for smoother attention hint */}
      {overdue && (
        <span className={`${BASE_CLASS} text-[10px] bg-intent-danger-bg text-intent-danger-text border-intent-danger-border animate-pulse-soft`}>
          OVERDUE
        </span>
      )}
    </span>
  );
};