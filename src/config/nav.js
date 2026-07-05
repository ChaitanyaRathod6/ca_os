import { LayoutGrid, Users, CalendarCheck, FileText, Bell, FileSpreadsheet, Search, BarChart3, Radio, Settings, UserCheck } from 'lucide-react';

export const NAV_GROUPS = [
  {
    label: 'Practice',
    items: [
      { path: '/overview', label: 'Dashboard', icon: LayoutGrid },
      { path: '/clients', label: 'Clients', icon: Users },
      { path: '/compliance', label: 'Compliance', icon: CalendarCheck },
      { path: '/documents', label: 'Documents', icon: FileText },
    ],
  },
  {
    label: 'Operations',
    items: [
      { path: '/notices', label: 'Notices', icon: Bell },
      { path: '/invoices', label: 'Invoices', icon: FileSpreadsheet },
      { path: '/gst-recon', label: 'GST Recon', icon: Search },
    ],
  },
  {
    label: 'Insights',
    items: [
      { path: '/mis', label: 'MIS Reports', icon: BarChart3 },
      { path: '/updates', label: 'Updates', icon: Radio },
    ],
  },
  {
    label: 'Admin',
    items: [
      { path: '/settings', label: 'Settings', icon: Settings },
      { path: '/staff-assignments', label: 'Staff Assignments', icon: UserCheck },
    ],
  },
];

export const NAV = NAV_GROUPS.flatMap((g) => g.items);

export const PAGE_META = {
  '/overview': { title: 'Dashboard', subtitle: 'Overview & key performance metrics' },
  '/clients': { title: 'Clients', subtitle: 'Manage client records and connections' },
  '/compliance': { title: 'Compliance', subtitle: 'Track filings and deadlines' },
  '/documents': { title: 'Documents', subtitle: 'Track and request client documents' },
  '/notices': { title: 'Notices', subtitle: 'Triage and respond to tax notices' },
  '/invoices': { title: 'Invoices', subtitle: 'Review and stage invoice entries' },
  '/gst-recon': { title: 'GST Recon', subtitle: 'Match GSTR-2B with books' },
  '/mis': { title: 'MIS Reports', subtitle: 'Virtual CFO reporting for clients' },
  '/updates': { title: 'Updates', subtitle: 'AI-curated compliance updates' },
  '/settings': { title: 'Settings', subtitle: 'Firm profile, connections, and billing' },
  '/staff-assignments': { title: 'Staff Assignments', subtitle: 'Manage staff-to-client assignments' },
};

export function titleForPath(pathname) {
  const allItems = NAV_GROUPS.flatMap((g) => g.items);
  const hit = [...allItems].sort((a, b) => b.path.length - a.path.length)
    .find((n) => pathname === n.path || pathname.startsWith(n.path + '/'));
  return hit ? hit.label : 'Dashboard';
}

export function subtitleForPath(pathname) {
  const meta = PAGE_META[pathname];
  if (meta) return meta.subtitle;
  const hit = [...NAV_GROUPS.flatMap((g) => g.items)].sort((a, b) => b.path.length - a.path.length)
    .find((n) => pathname.startsWith(n.path + '/'));
  if (hit) {
    const parentMeta = PAGE_META[hit.path];
    return parentMeta ? `Viewing: ${hit.label}` : '';
  }
  return '';
}