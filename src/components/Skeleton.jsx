import { cn } from '../utils/cn';

const base = 'animate-pulse bg-surface-secondary rounded';

const variants = {
  text: 'h-4 w-full',
  'text-short': 'h-4 w-3/4',
  heading: 'h-6 w-1/2',
  card: 'h-32 w-full rounded-2xl',
  'stat-card': 'h-24 w-full rounded-2xl',
  avatar: 'h-10 w-10 rounded-full',
  button: 'h-10 w-24 rounded-full',
  'table-row': 'h-12 w-full',
  'chart-bar': 'h-40 w-full rounded-2xl',
};

export function Skeleton({ variant = 'text', className, count = 1 }) {
  const cls = cn(base, variants[variant] || variants.text, className);

  if (count === 1) {
    return <div className={cls} />;
  }

  return (
    <div className="space-y-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={cls} />
      ))}
    </div>
  );
}

export function SkeletonCard({ className, children }) {
  return (
    <div className={cn('rounded-2xl border border-line p-5', className)}>
      <div className="space-y-4">
        <Skeleton variant="heading" />
        <Skeleton variant="text" />
        <Skeleton variant="text-short" />
      </div>
      {children}
    </div>
  );
}

export function SkeletonTable({ rows = 5, className }) {
  return (
    <div className={cn('rounded-2xl border border-line overflow-hidden', className)}>
      <div className="p-4 border-b border-line bg-surface-secondary">
        <div className="flex gap-4">
          <Skeleton variant="heading" className="w-1/4" />
          <Skeleton variant="heading" className="w-1/4" />
          <Skeleton variant="heading" className="w-1/4" />
          <Skeleton variant="heading" className="w-1/6" />
        </div>
      </div>
      <div className="p-4 space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex gap-4">
            <Skeleton variant="text" className="w-1/4" />
            <Skeleton variant="text" className="w-1/4" />
            <Skeleton variant="text" className="w-1/4" />
            <Skeleton variant="text" className="w-1/6" />
          </div>
        ))}
      </div>
    </div>
  );
}