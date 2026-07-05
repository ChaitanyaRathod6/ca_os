{/* CHANGED: Replaced broken CSS class references ('card', 'card-clickable') with inline Tailwind utilities
    since @layer components was removed from index.css during Tailwind v4 migration */}
import { cn } from '../utils/cn';

export const PuchoCard = ({ children, className = '', active = false, onClick = null, ...props }) => (
  <div
    onClick={onClick}
    className={cn(
      'bg-surface rounded-2xl border border-surface-border shadow-card transition-all duration-200 p-5',
      /* CHANGED: Inline clickable card styling — replaces removed 'card-clickable' CSS class */
      onClick && 'hover:shadow-card-hover hover:border-brand-200 cursor-pointer active:scale-[0.99]',
      active && 'border-brand-200 shadow-card-hover',
      className
    )}
    {...props}
  >
    {children}
  </div>
);