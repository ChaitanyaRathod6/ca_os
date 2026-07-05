import { cn } from '../utils/cn';

export const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
  variant = 'page',
  className,
}) => {
  if (variant === 'table') {
    return (
      <div className={cn('bg-surface rounded-2xl border border-surface-border shadow-card transition-all duration-200 flex flex-col items-center justify-center py-16 text-center', className)}>
        {Icon && (
          <div className="w-14 h-14 bg-surface-tertiary rounded-2xl flex items-center justify-center mb-4">
            <Icon className="w-6 h-6 text-text-muted" strokeWidth={1.5} />
          </div>
        )}
        <h3 className="text-base font-semibold text-text-primary">{title || 'No data found'}</h3>
        {description && <p className="text-sm text-text-secondary mt-1">{description}</p>}
      </div>
    );
  }

  return (
    <div className={cn('bg-surface rounded-2xl border border-surface-border shadow-card transition-all duration-200 flex flex-col items-center justify-center p-12 text-center border-dashed border-2', className)}>
      {Icon && (
        <div className="w-16 h-16 bg-surface-tertiary rounded-2xl flex items-center justify-center mb-4">
          <Icon className="w-7 h-7 text-text-muted" strokeWidth={1.5} />
        </div>
      )}
      <h3 className="text-base font-semibold text-text-primary mb-1">{title || 'Nothing here yet'}</h3>
      {description && <p className="text-sm text-text-secondary max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};