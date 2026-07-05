export const REVERSE_METRICS = [
  'overdueCount',
  'openNotices',
  'itcAtRisk',
  'pendingReturns',
  'payable',
  'deductions',
];

export function deltaColor(value, metricName) {
  if (value == null || value === undefined) return '';
  const isPositive = value > 0;
  const isGood = REVERSE_METRICS.includes(metricName) ? !isPositive : isPositive;
  return isGood ? 'text-intent-success-text' : 'text-intent-danger-text';
}
