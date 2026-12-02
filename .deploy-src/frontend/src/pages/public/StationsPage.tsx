import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useStations } from '@/hooks/useContent';
import { PageHero } from '@/components/common/PageHero';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { StationCard } from '@/features/stations/StationCard';
import { StationDetailModal } from '@/features/stations/StationDetailModal';
import { StationsMap } from '@/features/stations/StationsMap';
import { VERIFICATION_STATUSES } from '@/types';
import type { Station } from '@/types';

export function StationsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('');
  const [verification, setVerification] = useState('');
  const [active, setActive] = useState<Station | null>(null);

  const params = useMemo(
    () => ({
      page: 1,
      page_size: 100,
      search: query || undefined,
      city: city || undefined,
      region: region || undefined,
      verification_status: (verification || undefined) as Station['verification_status'] | undefined,
    }),
    [query, city, region, verification],
  );
  const { data, isLoading, isError, refetch } = useStations(params);

  const items = useMemo(() => data?.items ?? [], [data]);

  const cities = useMemo(
    () => Array.from(new Set(items.map((station) => station.city))).filter(Boolean).sort(),
    [items],
  );
  const regions = useMemo(
    () => Array.from(new Set(items.map((station) => station.region))).filter(Boolean).sort(),
    [items],
  );

  const applySearch = () => setQuery(search.trim());

  const resetFilters = () => {
    setSearch('');
    setQuery('');
    setCity('');
    setRegion('');
    setVerification('');
  };

  const verificationOptions = VERIFICATION_STATUSES.map((status) => ({
    value: status,
    label: t(`status.verification.${status}`),
  }));

  return (
    <>
      <PageHero eyebrow={t('stations.title')} title={t('stations.subtitle')} />

      <section className="section-y">
        <div className="container-page">
          <form
            className="card-surface flex flex-col gap-4 p-5 lg:flex-row lg:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              applySearch();
            }}
          >
            <Input
              label={t('common.search')}
              placeholder={t('stations.searchPlaceholder')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              wrapperClassName="flex-1"
            />
            <Select
              label={t('stations.filterCity')}
              value={city}
              onChange={(event) => setCity(event.target.value)}
              options={cities.map((item) => ({ value: item, label: item }))}
              placeholder={t('stations.allCities')}
              wrapperClassName="lg:w-48"
            />
            <Select
              label={t('stations.filterRegion')}
              value={region}
              onChange={(event) => setRegion(event.target.value)}
              options={regions.map((item) => ({ value: item, label: item }))}
              placeholder={t('stations.allRegions')}
              wrapperClassName="lg:w-48"
            />
            <Select
              label={t('stations.filterVerification')}
              value={verification}
              onChange={(event) => setVerification(event.target.value)}
              options={verificationOptions}
              placeholder={t('common.all')}
              wrapperClassName="lg:w-56"
            />
            <div className="flex gap-2">
              <Button type="submit" leftIcon={<Search aria-hidden="true" className="h-4 w-4" />}>
                {t('common.search')}
              </Button>
              <Button type="button" variant="outline" onClick={resetFilters}>
                {t('common.reset')}
              </Button>
            </div>
          </form>

          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <AsyncBoundary
                isLoading={isLoading}
                isError={isError}
                isEmpty={items.length === 0}
                onRetry={() => void refetch()}
                emptyTitle={t('stations.emptyTitle')}
                emptyDescription={t('stations.emptyText')}
                skeleton={
                  <div className="grid gap-5 sm:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <SkeletonCard key={index} />
                    ))}
                  </div>
                }
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  {items.map((station) => (
                    <StationCard
                      key={station.id}
                      station={station}
                      onDetails={setActive}
                      detailsLabel={t('common.details')}
                    />
                  ))}
                </div>
              </AsyncBoundary>
            </div>

            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-24">
                <h2 className="text-base font-semibold text-navy">{t('stations.mapTitle')}</h2>
                <div className="mt-3">
                  <StationsMap stations={items} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <StationDetailModal station={active} onClose={() => setActive(null)} />
    </>
  );
}
