import { Search } from 'lucide-react';
import { cn } from '../utils/cn';

export const SearchInput = ({
  value,
  onChange,
  placeholder = 'Search...',
  className,
  inputClassName,
}) => (
  <div className={cn('relative', className)}>
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
    <input
      type="text"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      aria-label={placeholder}
      className={cn(
        'w-full pl-9 pr-4 h-9 bg-[var(--surface)] border border-[var(--border-default)] rounded-xl',
        'text-sm text-[var(--text-primary)] placeholder:text-[var(--text-disabled)]',
        'focus:outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100',
        'transition-colors duration-150',
        inputClassName
      )}
    />
  </div>
);