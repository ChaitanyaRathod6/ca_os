import { AlertTriangle } from 'lucide-react';

export const ErrorFallback = ({ error, resetErrorBoundary }) => {
  return (
    <div className="bg-surface rounded-2xl border border-surface-border shadow-card transition-all duration-200 border-red-200 bg-red-50 flex flex-col items-center justify-center text-center p-8 min-h-[200px]">
      <AlertTriangle className="w-8 h-8 text-red-600 mb-3" strokeWidth={1.5} />
      <h3 className="text-sm font-semibold text-red-700">Something went wrong</h3>
      <p className="text-xs text-red-600/70 mt-1 mb-4 max-w-[250px] truncate">
        {error?.message || 'An unexpected error occurred'}
      </p>
      {resetErrorBoundary && (
        <button onClick={resetErrorBoundary} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-text-primary text-sm font-medium border border-surface-border hover:bg-surface-secondary hover:border-brand-200 active:bg-surface-tertiary transition-all duration-200 text-red-600 text-xs">
          Try Again
        </button>
      )}
    </div>
  );
};