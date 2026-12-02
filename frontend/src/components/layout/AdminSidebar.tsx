import { NavLink } from 'react-router-dom';
import { Fuel, LogOut } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAuth } from '@/store/auth';
import { ADMIN_NAV } from './admin-nav';

export interface AdminSidebarProps {
  onNavigate?: () => void;
}

export function AdminSidebar({ onNavigate }: AdminSidebarProps) {
  const { t } = useTranslation();
  const { user, isAdmin, logout } = useAuth();

  const items = ADMIN_NAV.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="flex h-full flex-col bg-navy">
      <div className="flex h-16 items-center gap-2.5 border-b border-navy-800 px-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-amber text-navy-900">
          <Fuel aria-hidden="true" className="h-4 w-4" />
        </span>
        <span className="text-sm font-bold tracking-tight text-white">КАЗОЙЛТРАНС</span>
      </div>

      <nav aria-label={t('admin.panelTitle')} className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/admin'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    [
                      'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber',
                      isActive
                        ? 'bg-navy-700 text-white'
                        : 'text-navy-200 hover:bg-navy-800 hover:text-white',
                    ].join(' ')
                  }
                >
                  <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span className="truncate">{t(item.labelKey)}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-navy-800 px-5 py-4">
        <p className="truncate text-sm font-medium text-white">{user?.full_name}</p>
        <p className="truncate text-xs text-navy-300">{user ? t(`status.role.${user.role}`) : ''}</p>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-3 inline-flex items-center gap-2 rounded-md px-1 text-xs font-medium text-navy-200 transition-colors hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
        >
          <LogOut aria-hidden="true" className="h-4 w-4" />
          {t('nav.logout')}
        </button>
      </div>
    </div>
  );
}
