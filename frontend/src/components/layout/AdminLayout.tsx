import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { AdminSidebar } from './AdminSidebar';
import { AdminTopbar } from './AdminTopbar';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { findAdminNavItem } from './admin-nav';
import { DemoNotice } from '@/components/common/DemoNotice';

export function AdminLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const navItem = findAdminNavItem(location.pathname);

  const breadcrumbs = navItem
    ? [
        { label: t('admin.panelTitle'), to: '/admin' },
        { label: t(navItem.labelKey) },
      ]
    : [{ label: t('admin.panelTitle'), to: '/admin' }];

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <DemoNotice />
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="fixed inset-y-0 left-0 w-64">
            <AdminSidebar />
          </div>
        </aside>

        {menuOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-navy-950/60"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative h-full w-72 max-w-[85%] shadow-card-hover">
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label={t('nav.closeMenu')}
                className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-md bg-navy-800 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
              <AdminSidebar onNavigate={() => setMenuOpen(false)} />
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <AdminTopbar onOpenMenu={() => setMenuOpen(true)} />
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Breadcrumbs items={breadcrumbs} className="mb-4" />
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
