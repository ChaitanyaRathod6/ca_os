import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '../utils/cn';
import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import useAppStore from '../store/appStore';
import { NAV_GROUPS } from '../config/nav';

export const Sidebar = ({ isMobileOpen, setIsMobileOpen, isCollapsed, onToggleCollapse }) => {
  const { user, firmName, logout } = useAuth();
  const navigate = useNavigate();

  const displayName = user?.user_metadata?.contact_name || user?.user_metadata?.firm_name || firmName || 'User';
  const email = user?.email || '';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <>
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 z-20 lg:hidden backdrop-blur-sm"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <aside
        aria-label="Main navigation"
        className={cn(
          'h-screen flex flex-col fixed inset-y-0 left-0 z-30 flex-shrink-0',
          'bg-[var(--surface)] border-r border-[var(--border-subtle)]',
          'transition-all duration-300',
          isCollapsed ? 'w-[var(--sidebar-collapsed)]' : 'w-[var(--sidebar-width)]',
          'lg:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <Link
          to="/overview"
          aria-label="Go to dashboard"
          className={cn(
            'flex items-center border-b border-[var(--border-subtle)] flex-shrink-0',
            isCollapsed ? 'justify-center h-[var(--header-height)]' : 'px-5 h-[var(--header-height)] gap-2.5'
          )}
        >
          <img
            src="https://cdn.prod.website-files.com/690ec911550adb97c4a56495/69399fa4c6253325791cd9ce_pucho%20logo.webp"
            alt="Pucho Logo"
            className="h-7 object-contain flex-shrink-0"
          />
          {!isCollapsed && (
            <span className="font-semibold text-[var(--text-primary)] text-sm tracking-tight truncate">
              CA Practice OS
            </span>
          )}
        </Link>

        <nav className="flex-1 py-2 overflow-y-auto custom-scrollbar touch-action-pan-y overscroll-contain" aria-label="Navigation sections">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className={cn('mb-1', isCollapsed ? 'px-2' : 'px-3')}>
              {!isCollapsed && (
                <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-disabled)] select-none">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavItem
                    key={item.path}
                    item={item}
                    isCollapsed={isCollapsed}
                    onItemClick={() => {
                      if (isMobileOpen) setIsMobileOpen(false);
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <CollapseButton
          isCollapsed={isCollapsed}
          onToggle={() => onToggleCollapse(!isCollapsed)}
        />

        <div className="border-t border-[var(--border-subtle)] px-3 py-2.5 flex-shrink-0">
          <div className={cn('flex items-center', isCollapsed ? 'justify-center flex-col gap-1.5' : 'gap-2')}>
            <div className={cn(
              'flex items-center gap-2.5 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer transition-colors',
              isCollapsed ? 'justify-center p-1' : 'flex-1 min-w-0 p-1.5'
            )}>
              <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                {initials}
              </div>
              {!isCollapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{displayName}</p>
                  {email && (
                    <p className="text-[10px] text-[var(--text-tertiary)] truncate">{email}</p>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg p-1.5 text-[var(--text-disabled)] hover:text-[var(--danger-600)] hover:bg-[var(--danger-50)] transition-colors"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

const NavItem = ({ item, isCollapsed, onItemClick }) => {
  const { pathname } = useLocation();
  const invoices = useAppStore((s) => s.invoices);
  const notices = useAppStore((s) => s.notices);
  const complianceItems = useAppStore((s) => s.complianceItems);

  const active = pathname === item.path || pathname.startsWith(item.path + '/');

  const getBadge = () => {
    if (item.path === '/notices') {
      const open = notices.filter((n) => n.status !== 'sent' && n.status !== 'resolved').length;
      return open > 0 ? { count: open, type: 'danger' } : null;
    }
    if (item.path === '/invoices') {
      const pending = invoices.filter((i) => i.status === 'extracted').length;
      return pending > 0 ? { count: pending, type: 'warning' } : null;
    }
    if (item.path === '/compliance') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const overdue = complianceItems.filter((d) => {
        if (d.status === 'filed') return false;
        return new Date(d.dueDate) < today;
      }).length;
      return overdue > 0 ? { count: overdue, type: 'danger' } : null;
    }
    if (item.path === '/documents') {
      const pending = useAppStore.getState().documents.filter((d) => d.status === 'Requested').length;
      return pending > 0 ? { count: pending, type: 'info' } : null;
    }
    return null;
  };

  const badge = getBadge();

  const badgeColors = {
    danger: 'bg-[var(--danger-500)]',
    warning: 'bg-[var(--warning-500)]',
    info: 'bg-[var(--info-500)]',
  };

  return (
    <Link
      to={item.path}
      onClick={onItemClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'nav-item',
        isCollapsed ? 'justify-center w-8 mx-auto' : 'px-2.5',
        active ? 'nav-item-active' : ''
      )}
    >
      <item.icon className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={active ? 2 : 1.75} />
      {!isCollapsed && (
        <>
          <span className="flex-1 truncate">{item.label}</span>
          {badge && (
            <span className={cn(
              'min-w-[18px] h-[18px] rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0',
              badgeColors[badge.type] || badgeColors.info
            )}>
              {badge.count}
            </span>
          )}
        </>
      )}
      {isCollapsed && badge && (
        <span className={cn(
          'absolute top-1 right-1 w-2 h-2 rounded-full',
          badgeColors[badge.type] || badgeColors.info
        )} />
      )}
    </Link>
  );
};

const CollapseButton = ({ isCollapsed, onToggle }) => (
  <div className={cn('px-3 py-1.5 flex-shrink-0', isCollapsed && 'px-2')}>
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-center gap-1.5 h-7 rounded-lg text-[10px] text-[var(--text-disabled)] hover:text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] transition-all"
      aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      {isCollapsed ? (
        <ChevronRight className="w-3.5 h-3.5" />
      ) : (
        <>
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Collapse</span>
        </>
      )}
    </button>
  </div>
);