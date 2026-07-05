{/* CHANGED: Added left border accent, larger icon container with subtle shadow,
    group hover effects (lift + shadow), and improved visual depth. */}
import { PuchoCard } from './PuchoCard';
import { cn } from '../utils/cn';
import { formatIndianNumber } from '../utils/format';
import { deltaColor } from '../utils/metrics';
import { TrendingUp, TrendingDown } from 'lucide-react';

const COLOR_MAP = {
  brand:  { iconBg: 'bg-brand-100', iconColor: 'text-brand-600', border: 'border-l-brand-500' },
  blue:   { iconBg: 'bg-blue-100', iconColor: 'text-blue-600', border: 'border-l-blue-500' },
  green:  { iconBg: 'bg-intent-success-bg', iconColor: 'text-intent-success-text', border: 'border-l-intent-success-text' },
  amber:  { iconBg: 'bg-intent-warning-bg', iconColor: 'text-intent-warning-text', border: 'border-l-intent-warning-text' },
  red:    { iconBg: 'bg-intent-danger-bg', iconColor: 'text-intent-danger-text', border: 'border-l-intent-danger-text' },
  purple: { iconBg: 'bg-purple-100', iconColor: 'text-purple-600', border: 'border-l-purple-500' },
  indigo: { iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600', border: 'border-l-indigo-500' },
};

export const StatCard = ({
  icon: Icon,
  label,
  value,
  change,
  inverse = false,
  color = 'brand',
  accentColor,
  iconColor: iconColorOverride,
}) => {
  const colors = COLOR_MAP[color] || COLOR_MAP.brand;
  const iconBg = accentColor || colors.iconBg;
  const iconColor = iconColorOverride || colors.iconColor;

  let trendLabel = '';
  let trendColor = 'text-text-tertiary';
  let TrendIcon = null;

  if (change !== undefined && change !== null) {
    const isPositive = change > 0;
    if (change !== 0) {
      trendLabel = `${isPositive ? '+' : ''}${change}%`;
      const isGood = inverse ? !isPositive : isPositive;
      const colorClass = deltaColor(change, label);
      trendColor = colorClass || 'text-text-tertiary';
      TrendIcon = isPositive ? TrendingUp : TrendingDown;
    } else {
      trendLabel = '0%';
    }
  }

  return (
    <PuchoCard className={cn(
      'flex flex-col justify-between py-4 px-4 overflow-hidden min-w-0 transition-all duration-200 ease-smooth',
      'hover:-translate-y-0.5 hover:shadow-card-hover',
      'border-l-[3px]',
      colors.border
    )}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-text-tertiary text-[10px] font-bold uppercase tracking-wider truncate">
            {label}
          </p>
          <p className="text-xl lg:text-2xl font-bold tracking-tight leading-tight text-text-primary mt-0.5 truncate">
            {typeof value === 'number' ? formatIndianNumber(value) : value}
          </p>
          {change !== undefined && (
            <p className={cn('text-[10px] font-semibold mt-0.5 truncate flex items-center gap-1', trendColor)}>
              {TrendIcon && <TrendIcon className="w-3 h-3" />}
              {trendLabel}
            </p>
          )}
        </div>
        {/* CHANGED: Larger icon container with subtle shadow for visual depth */}
        {Icon && (
          <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ml-3 shadow-sm', iconBg)}>
            <Icon className={cn('w-[18px] h-[18px]', iconColor)} strokeWidth={1.5} />
          </div>
        )}
      </div>
    </PuchoCard>
  );
};