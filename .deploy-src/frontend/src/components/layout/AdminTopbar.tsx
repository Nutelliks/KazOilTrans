import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ExternalLink, LogOut, User as UserIcon } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAuth } from '@/store/auth';
import { useDashboard } from '@/hooks/useAdmin';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

export interface AdminTopbarProps {
  onOpenMenu: () => void;
}

export function AdminTopbar({ onOpenMenu }: AdminTopbarProps) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { data: dashboard } = useDashboard();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const unread = dashboard?.unread_messages ?? 0;

  return (
    <header className="sticky top-0 z-30 border-b border-surface-200 bg-white">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={t('common.openMenu')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-surface-300 text-navy-600 transition-colors hover:bg-surface-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <span className="text-sm font-semibold text-navy lg:hidden">{t('admin.panelTitle')}</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher className="hidden sm:block" />

          <Link
            to="/"
            className="hidden items-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-medium text-navy-600 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber sm:inline-flex"
          >
            {t('admin.nav.viewSite')}
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>

          <Link
            to="/admin/messages"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-md text-navy-600 transition-colors hover:bg-surface-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
            aria-label={t('admin.nav.messages')}
          >
            <Bell aria-hidden="true" className="h-5 w-5" />
            {unread > 0 ? (
              <span className="absolute right-1.5 top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber px-1 text-[10px] font-bold text-navy-900">
                {unread > 99 ? '99+' : unread}
              </span>
            ) : null}
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2 rounded-md px-1.5 py-1.5 transition-colors hover:bg-surface-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
                {user?.full_name?.slice(0, 1).toUpperCase() ?? 'A'}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-xs font-semibold text-navy">{user?.full_name}</span>
                <span className="block text-[11px] text-navy-400">
                  {user ? t(`status.role.${user.role}`) : ''}
                </span>
              </span>
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-lg border border-surface-200 bg-white shadow-card-hover"
              >
                <div className="border-b border-surface-200 px-4 py-3">
                  <p className="flex items-center gap-2 text-sm font-medium text-navy">
                    <UserIcon aria-hidden="true" className="h-4 w-4 text-navy-400" />
                    {user?.full_name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-navy-500">{user?.email}</p>
                  <p className="mt-1 text-xs text-navy-400">
                    {user ? t(`status.role.${user.role}`) : ''}
                  </p>
                </div>
                <Link
                  to="/admin/settings"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-navy-700 transition-colors hover:bg-surface-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                >
                  {t('admin.nav.settings')}
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void logout()}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-danger transition-colors hover:bg-danger-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                >
                  <LogOut aria-hidden="true" className="h-4 w-4" />
                  {t('nav.logout')}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
