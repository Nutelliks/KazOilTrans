import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Fuel, Menu, X, Phone } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { Button } from '@/components/ui/Button';

export function PublicHeader() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/about', label: t('nav.about') },
    { to: '/services', label: t('nav.services') },
    { to: '/products', label: t('nav.products') },
    { to: '/stations', label: t('nav.stations') },
    { to: '/news', label: t('nav.news') },
    { to: '/contact', label: t('nav.contact') },
  ];

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-navy-800 bg-navy">
      <div className="container-page">
        <div className="flex h-16 items-center justify-between gap-4 lg:h-20">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-amber text-navy-900">
              <Fuel aria-hidden="true" className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-bold tracking-tight text-white sm:text-base">
                КАЗОЙЛТРАНС
              </span>
              <span className="hidden text-[11px] text-navy-300 sm:block">
                {t('common.brandTagline')}
              </span>
            </span>
          </Link>

          <nav aria-label={t('nav.primary')} className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      [
                        'inline-flex h-9 items-center rounded-md px-3 text-sm font-medium transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber',
                        isActive
                          ? 'bg-navy-700 text-white'
                          : 'text-navy-200 hover:bg-navy-800 hover:text-white',
                      ].join(' ')
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <LanguageSwitcher />
            <Link to="/wholesale">
              <Button variant="secondary" size="sm" leftIcon={<Phone aria-hidden="true" className="h-4 w-4" />}>
                {t('nav.wholesale')}
              </Button>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="public-mobile-menu"
            aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-navy-700 text-white transition-colors hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber lg:hidden"
          >
            {open ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div id="public-mobile-menu" className="border-t border-navy-800 bg-navy lg:hidden">
          <div className="container-page py-4">
            <nav aria-label={t('nav.primary')}>
              <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                {navItems.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        [
                          'flex h-10 items-center rounded-md px-3 text-sm font-medium transition-colors',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber',
                          isActive ? 'bg-navy-700 text-white' : 'text-navy-200 hover:bg-navy-800 hover:text-white',
                        ].join(' ')
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-navy-800 pt-4">
              <LanguageSwitcher />
              <Link to="/wholesale" className="inline-flex">
                <Button variant="secondary" size="sm">
                  {t('nav.wholesale')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
