import { useState, useRef, useEffect } from 'react';
import { Menu, LogOut } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { titleForPath, subtitleForPath } from '../config/nav';
import { useAuth } from '../context/AuthContext';

export const Header = ({ onMenuClick }) => {
  const { pathname } = useLocation();
  const { user, logout, role } = useAuth();
  const title = titleForPath(pathname);
  const subtitle = subtitleForPath(pathname);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const displayName = user?.user_metadata?.contact_name || user?.user_metadata?.firm_name || user?.email?.split('@')[0] || 'User';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const roleBadge = {
    owner: 'bg-purple-100 text-purple-700',
    admin: 'bg-purple-100 text-purple-700',
    manager: 'bg-blue-100 text-blue-700',
    staff: 'bg-gray-100 text-gray-700',
  }[role] || 'bg-gray-100 text-gray-600';

  return (
    <header className="sticky top-0 z-20 h-16 px-6 flex items-center justify-between bg-white/80 backdrop-blur-xl border-b border-line">
      <div className="flex items-center gap-4 min-w-0">
        <button onClick={onMenuClick} className="lg:hidden p-2 -ml-1 rounded-lg text-ink-muted hover:bg-canvas-soft">
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex flex-col justify-center min-w-0">
          <h1 className="text-lg font-semibold text-ink leading-none">{title}</h1>
          {subtitle && <p className="text-xs text-ink-muted mt-1 leading-none hidden sm:block truncate">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3 flex-shrink-0" ref={dropdownRef}>
        <span className="hidden sm:inline text-xs font-medium text-ink-muted bg-canvas-soft px-3 py-1.5 rounded-lg">
          Pucho CA OS
        </span>

        <button
          onClick={() => setDropdownOpen((o) => !o)}
          className="flex items-center gap-2.5 pl-2 pr-1.5 py-1.5 rounded-full hover:bg-canvas-soft transition-colors"
        >
          <span className="hidden sm:block text-sm font-medium text-ink">{displayName}</span>
          <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-bold">
            {initials}
          </div>
        </button>

        {dropdownOpen && (
          <div className="absolute top-16 right-4 w-56 bg-white rounded-2xl shadow-lg border border-line p-2 z-50">
            <div className="px-3 py-2.5 border-b border-line/50">
              <p className="text-sm font-semibold text-ink">{displayName}</p>
              <p className="text-xs text-ink-muted mt-0.5">{user?.email}</p>
              <span className={`inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${roleBadge}`}>
                {role?.toUpperCase() ?? ''}
              </span>
            </div>
            <div className="py-1">
              <button
                onClick={() => { setDropdownOpen(false); logout(); }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};