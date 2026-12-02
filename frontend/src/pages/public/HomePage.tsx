import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Factory,
  Fuel,
  Mail,
  MapPin,
  Phone,
  Truck,
} from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useNews, useProducts, useServices, useSiteInfo, useStations } from '@/hooks/useContent';
import { Button } from '@/components/ui/Button';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { SectionHeading } from '@/components/common/SectionHeading';
import { ServiceCard } from '@/features/services/ServiceCard';
import { ProductCard } from '@/features/products/ProductCard';
import { StationCard } from '@/features/stations/StationCard';
import { NewsCard } from '@/features/news/NewsCard';
import { ServiceDetailModal } from '@/features/services/ServiceDetailModal';
import { ProductDetailModal } from '@/features/products/ProductDetailModal';
import { StationDetailModal } from '@/features/stations/StationDetailModal';
import { useState } from 'react';
import type { Product, Service, Station } from '@/types';

const ACTIVITY_ICONS = [Fuel, Factory, Truck, Building2];

export function HomePage() {
  const { t } = useTranslation();
  const { data: siteInfo } = useSiteInfo();
  const { data: services, isLoading: servicesLoading } = useServices({ page_size: 4 });
  const { data: products, isLoading: productsLoading } = useProducts({ page_size: 4 });
  const { data: stations, isLoading: stationsLoading } = useStations({ page_size: 4 });
  const { data: news } = useNews({ page_size: 3 });

  const [activeService, setActiveService] = useState<Service | null>(null);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [activeStation, setActiveStation] = useState<Station | null>(null);

  const activities = siteInfo?.activities ?? [];
  const hasContact =
    Boolean(siteInfo?.phone) || Boolean(siteInfo?.email) || Boolean(siteInfo?.address);

  return (
    <>
      {/* Hero */}
      <section className="bg-navy">
        <div className="container-page grid gap-10 py-16 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <span className="eyebrow">{siteInfo?.legal_name ?? 'ТОО «КАЗОЙЛТРАНС»'}</span>
            <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              {t('home.heroTitle')}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-navy-200 sm:text-lg">
              {t('home.heroSubtitle')}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/wholesale">
                <Button variant="secondary" size="lg" rightIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}>
                  {t('home.heroCtaPrimary')}
                </Button>
              </Link>
              <Link to="/logistics">
                <Button
                  variant="outlineOnDark"
                  size="lg"
                >
                  {t('home.heroCtaSecondary')}
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-navy-700 bg-navy-800/60 p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
                {t('home.directionsTitle')}
              </p>
              <ul className="mt-4 space-y-3">
                {activities.length === 0
                  ? [0, 1, 2, 3].map((index) => <Skeleton key={index} className="h-5 w-full" />)
                  : activities.map((activity, index) => {
                      const Icon = ACTIVITY_ICONS[index % ACTIVITY_ICONS.length];
                      return (
                        <li key={activity} className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-navy-700 text-amber">
                            <Icon aria-hidden="true" className="h-4 w-4" />
                          </span>
                          <span className="text-sm leading-relaxed text-navy-100">{activity}</span>
                        </li>
                      );
                    })}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="section-y bg-white">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow={t('home.servicesTitle')}
              title={t('home.servicesSubtitle')}
            />
            <Link to="/services">
              <Button variant="link" rightIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}>
                {t('home.servicesAll')}
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {servicesLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="card-surface p-6">
                    <Skeleton className="h-8 w-12" />
                    <Skeleton className="mt-4 h-5 w-3/4" />
                    <SkeletonText className="mt-3" lines={3} />
                  </div>
                ))
              : (services?.items ?? []).map((service, index) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    index={index}
                    onDetails={setActiveService}
                    detailsLabel={t('common.details')}
                  />
                ))}
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="section-y">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow={t('home.productsTitle')} title={t('home.productsSubtitle')} />
            <Link to="/products">
              <Button variant="link" rightIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}>
                {t('home.productsAll')}
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {productsLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="card-surface p-5">
                    <Skeleton className="h-5 w-2/3" />
                    <SkeletonText className="mt-4" lines={3} />
                  </div>
                ))
              : (products?.items ?? []).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onDetails={setActiveProduct}
                    detailsLabel={t('common.details')}
                  />
                ))}
          </div>
        </div>
      </section>

      {/* Stations */}
      <section className="section-y bg-white">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow={t('home.stationsTitle')} title={t('home.stationsSubtitle')} />
            <Link to="/stations">
              <Button variant="link" rightIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}>
                {t('home.stationsAll')}
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stationsLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="card-surface p-5">
                    <Skeleton className="h-5 w-3/4" />
                    <SkeletonText className="mt-4" lines={2} />
                  </div>
                ))
              : (stations?.items ?? []).map((station) => (
                  <StationCard
                    key={station.id}
                    station={station}
                    onDetails={setActiveStation}
                    detailsLabel={t('common.details')}
                  />
                ))}
          </div>
        </div>
      </section>

      {/* Wholesale CTA */}
      <section className="bg-navy py-14 lg:py-16">
        <div className="container-page grid items-center gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {t('home.wholesaleTitle')}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-navy-200">
              {t('home.wholesaleText')}
            </p>
          </div>
          <div className="flex lg:justify-end">
            <Link to="/wholesale">
              <Button variant="secondary" size="lg">
                {t('home.wholesaleCta')}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Logistics CTA */}
      <section className="bg-white py-14 lg:py-16">
        <div className="container-page grid items-center gap-8 lg:grid-cols-2">
          <div className="order-2 flex lg:order-1 lg:justify-start">
            <Link to="/logistics">
              <Button variant="primary" size="lg" leftIcon={<Truck aria-hidden="true" className="h-4 w-4" />}>
                {t('home.logisticsCta')}
              </Button>
            </Link>
          </div>
          <div className="order-1 lg:order-2 lg:pl-8">
            <h2 className="text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
              {t('home.logisticsTitle')}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-navy-500">
              {t('home.logisticsText')}
            </p>
          </div>
        </div>
      </section>

      {/* News */}
      {(news?.items ?? []).length > 0 ? (
        <section className="section-y">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading eyebrow={t('home.newsTitle')} title={t('news.subtitle')} />
              <Link to="/news">
                <Button variant="link" rightIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}>
                  {t('home.newsAll')}
                </Button>
              </Link>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {(news?.items ?? []).map((article) => (
                <NewsCard key={article.id} article={article} readMoreLabel={t('news.readMore')} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Contact */}
      <section className="section-y bg-navy">
        <div className="container-page grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow={t('home.contactTitle')} title={t('home.contactText')} />
            <div className="mt-8 space-y-3">
              {siteInfo?.phone ? (
                <a
                  href={`tel:${siteInfo.phone.replace(/\s/g, '')}`}
                  className="flex items-center gap-3 text-navy-100 transition-colors hover:text-amber"
                >
                  <Phone aria-hidden="true" className="h-5 w-5 shrink-0 text-amber" />
                  {siteInfo.phone}
                </a>
              ) : null}
              {siteInfo?.email ? (
                <a
                  href={`mailto:${siteInfo.email}`}
                  className="flex items-center gap-3 text-navy-100 transition-colors hover:text-amber"
                >
                  <Mail aria-hidden="true" className="h-5 w-5 shrink-0 text-amber" />
                  {siteInfo.email}
                </a>
              ) : null}
              {siteInfo?.address ? (
                <p className="flex items-center gap-3 text-navy-100">
                  <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-amber" />
                  {siteInfo.address}
                </p>
              ) : null}
              {!hasContact ? (
                <p className="text-sm leading-relaxed text-navy-300">{t('home.contactPlaceholderNote')}</p>
              ) : null}
              {siteInfo?.working_hours ? (
                <p className="text-sm text-navy-300">{siteInfo.working_hours}</p>
              ) : null}
            </div>
            <Link to="/contact" className="mt-7 inline-flex">
              <Button variant="secondary">{t('home.contactCta')}</Button>
            </Link>
          </div>

          <div className="rounded-xl border border-navy-700 bg-navy-800/60 p-6">
            <p className="text-sm font-semibold text-white">{t('home.wholesaleTitle')}</p>
            <p className="mt-2 text-sm leading-relaxed text-navy-200">{t('home.wholesaleText')}</p>
            <Link to="/wholesale" className="mt-5 inline-flex">
              <Button variant="outlineOnDark">
                {t('home.wholesaleCta')}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <ServiceDetailModal service={activeService} onClose={() => setActiveService(null)} />
      <ProductDetailModal product={activeProduct} onClose={() => setActiveProduct(null)} />
      <StationDetailModal station={activeStation} onClose={() => setActiveStation(null)} />
    </>
  );
}
