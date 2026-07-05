import { useMemo } from 'react';

const SIZE = 140;
const STROKE_WIDTH = 10;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function colorForScore(score) {
  if (score >= 80) return '#10B981';
  if (score >= 60) return '#F59E0B';
  return '#EF4444';
}

export const ComplianceHealthGauge = ({ filed, pending, overdue, total }) => {
  const score = useMemo(() => {
    if (total === 0) return 0;
    return Math.round(((filed * 1.0 + pending * 0.3) / total) * 100);
  }, [filed, pending, overdue, total]);

  const color = colorForScore(score);
  const dashOffset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE;

  const label = score >= 80 ? 'Excellent' : score >= 60 ? 'Needs Attention' : 'Critical';

  return (
    <div className="flex items-center gap-8">
      <div className="relative flex-shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90">
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth={STROKE_WIDTH}
          />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={color}
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.8s ease-out, stroke 0.4s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tracking-tight text-[var(--text-primary)]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
            {score}%
          </span>
          <span className="text-2xs text-[var(--text-tertiary)] font-medium mt-0.5">{label}</span>
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-1">Compliance Health</h2>
        <p className="text-sm text-[var(--text-tertiary)] mb-4">Overall filing status across all clients</p>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-xl font-bold text-[var(--success-600)]">{filed}</div>
            <div className="text-2xs text-[var(--text-tertiary)] font-medium mt-0.5">Filed</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-[var(--warning-600)]">{pending}</div>
            <div className="text-2xs text-[var(--text-tertiary)] font-medium mt-0.5">Pending</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-[var(--danger-600)]">{overdue}</div>
            <div className="text-2xs text-[var(--text-tertiary)] font-medium mt-0.5">Overdue</div>
          </div>
        </div>
      </div>
    </div>
  );
};