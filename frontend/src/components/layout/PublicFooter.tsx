import { Link } from 'react-router-dom';
import { Fuel, Mail, MapPin, Phone } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useSiteInfo } from '@/hooks/useContent';

export function PublicFooter() {
  const { t } = useTranslation();
  const { data: siteInfo } = useSiteInfo();

  const navItems = [
    { to: '/about', label: t('nav.about') },
    { to: '/services', label: t('nav.services') },
    { to: '/products', label: t('nav.products') },
    { to: '/stations', label: t('nav.stations') },
    { to: '/news', label: t('nav.news') },
    { to: '/contact', label: t('nav.contact') },
  ];

  const inquiryItems = [
    { to: '/wholesale', label: t('nav.wholesale') },
    { to: '/logistics', label: t('nav.logistics') },
  ];

  const hasContact =
    Boolean(siteInfo?.phone) || Boolean(siteInfo?.email) || Boolean(siteInfo?.address);

  return (
    <footer className="bg-navy text-navy-200">
      <div className="container-page py-12 lg:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-amber text-navy-900">
                <Fuel aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="text-base font-bold tracking-tight text-white">КАЗОЙЛТРАНС</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-navy-300">
              {siteInfo?.legal_name ?? 'ТОО «КАЗОЙЛТРАНС»'}
            </p>
            {siteInfo?.disclaimer ? (
              <p className="mt-3 text-xs leading-relaxed text-navy-400">{siteInfo.disclaimer}</p>
            ) : null}
          </div>

          <nav aria-label={t('nav.primary')}>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">{t('nav.primary')}</h2>
            <ul className="mt-4 space-y-2.5">
              {navItems.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-sm text-navy-300 transition-colors hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t('nav.wholesale')}>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              {t('nav.wholesale')}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {inquiryItems.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-sm text-navy-300 transition-colors hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/admin/login"
                  className="text-sm text-navy-300 transition-colors hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                >
                  {t('nav.admin')}
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              {t('nav.contact')}
            </h2>
            {hasContact ? (
              <ul className="mt-4 space-y-3 text-sm text-navy-300">
                {siteInfo?.phone ? (
                  <li className="flex items-start gap-2.5">
                    <Phone aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                    <a href={`tel:${siteInfo.phone.replace(/\s/g, '')}`} className="hover:text-amber">
                      {siteInfo.phone}
                    </a>
                  </li>
                ) : null}
                {siteInfo?.email ? (
                  <li className="flex items-start gap-2.5">
                    <Mail aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                    <a href={`mailto:${siteInfo.email}`} className="hover:text-amber">
                      {siteInfo.email}
                    </a>
                  </li>
                ) : null}
                {siteInfo?.address ? (
                  <li className="flex items-start gap-2.5">
                    <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                    <span>{siteInfo.address}</span>
                  </li>
                ) : null}
                {siteInfo?.working_hours ? (
                  <li className="text-navy-400">{siteInfo.working_hours}</li>
                ) : null}
              </ul>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-navy-400">{t('home.contactPlaceholderNote')}</p>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-navy-800 pt-6 text-xs text-navy-400">
          © {new Date().getFullYear()} {siteInfo?.company_name ?? 'ТОО «КАЗОЙЛТРАНС»'}. {t('common.rightsReserved')}
        </div>
      </div>
    </footer>
  );
}
