import { cn } from '../utils/cn';

const variantClasses = {
  primary:
    'bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 text-white shadow-sm hover:shadow-md',
  secondary:
    'bg-surface text-text-primary border border-surface-border hover:bg-surface-secondary',
  ghost:
    'text-text-secondary hover:text-text-primary hover:bg-surface-secondary',
  danger:
    'bg-intent-danger-text hover:bg-intent-danger-text/90 text-white shadow-sm',
};

const baseClasses =
  'inline-flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-full transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none';

export const PuchoButton = ({ children, variant = 'primary', className, icon: Icon, htmlType, loading, ...props }) => {
  return (
    <button
      type={htmlType || 'button'}
      className={cn(baseClasses, variantClasses[variant] || variantClasses.primary, className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <span className="inline-flex items-center gap-2">
          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          {children}
        </span>
      ) : (
        <>{Icon && <Icon className="w-4 h-4" />}{children}</>
      )}
    </button>
  );
};