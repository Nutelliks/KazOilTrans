import {
  Building2,
  FileText,
  Gauge,
  Mail,
  Newspaper,
  Package,
  Settings,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface AdminNavItem {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export const ADMIN_NAV: AdminNavItem[] = [
  { to: '/admin', labelKey: 'admin.nav.dashboard', icon: Gauge },
  { to: '/admin/requests', labelKey: 'admin.nav.requests', icon: FileText },
  { to: '/admin/messages', labelKey: 'admin.nav.messages', icon: Mail },
  { to: '/admin/stations', labelKey: 'admin.nav.stations', icon: Building2 },
  { to: '/admin/products', labelKey: 'admin.nav.products', icon: Package },
  { to: '/admin/services', labelKey: 'admin.nav.services', icon: Package },
  { to: '/admin/news', labelKey: 'admin.nav.news', icon: Newspaper },
  { to: '/admin/users', labelKey: 'admin.nav.users', icon: Users, adminOnly: true },
  { to: '/admin/settings', labelKey: 'admin.nav.settings', icon: Settings },
];

export function findAdminNavItem(pathname: string): AdminNavItem | undefined {
  return [...ADMIN_NAV]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
}
