import { Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ size = 'md', label = 'Loading...' }) => {
  const sizes = {
    sm: 'h-6 w-6 border-2',
    md: 'h-10 w-10 border-[3px]',
    lg: 'h-14 w-14 border-4',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12" role="status" aria-label={label}>
      <Loader2 className={`${sizes[size]} text-brand-500 animate-spin`} />
      {label && <p className="text-sm text-[var(--text-tertiary)]">{label}</p>}
    </div>
  );
};

export const PageLoading = () => (
  <div className="flex items-center justify-center h-[60vh]" role="status" aria-label="Loading page content">
    <div className="animate-spin rounded-full h-10 w-10 border-[3px] border-brand-200 border-t-brand-500" />
  </div>
);