import { cn } from '../utils/cn';

export const PageHeader = ({ title, subtitle, children, className }) => (
  <div className={cn('flex items-center justify-between flex-wrap gap-3 mb-6', className)}>
    <div className="min-w-0">
      <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight leading-none">{title}</h1>
      {subtitle && (
        <p className="text-sm text-[var(--text-tertiary)] mt-1 leading-none hidden sm:block truncate">
          {subtitle}
        </p>
      )}
    </div>
    {children && <div className="flex items-center gap-2 flex-shrink-0">{children}</div>}
  </div>
);