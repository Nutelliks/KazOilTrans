import { useState } from 'react';
import { useTranslation } from '@/i18n';
import { useServices } from '@/hooks/useContent';
import { PageHero } from '@/components/common/PageHero';
import { SectionHeading } from '@/components/common/SectionHeading';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { ServiceCard } from '@/features/services/ServiceCard';
import { ServiceDetailModal } from '@/features/services/ServiceDetailModal';
import type { Service } from '@/types';

export function ServicesPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch } = useServices({ page_size: 100 });
  const [active, setActive] = useState<Service | null>(null);

  const items = data?.items ?? [];

  return (
    <>
      <PageHero eyebrow={t('services.title')} title={t('services.subtitle')} />

      <section className="section-y">
        <div className="container-page">
          <SectionHeading eyebrow={t('services.allServices')} title={t('services.subtitle')} />

          <div className="mt-8">
            <AsyncBoundary
              isLoading={isLoading}
              isError={isError}
              isEmpty={items.length === 0}
              onRetry={() => void refetch()}
              emptyTitle={t('services.emptyTitle')}
              emptyDescription={t('services.emptyText')}
              skeleton={
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <SkeletonCard key={index} />
                  ))}
                </div>
              }
            >
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((service, index) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    index={index}
                    onDetails={setActive}
                    detailsLabel={t('common.details')}
                  />
                ))}
              </div>
            </AsyncBoundary>
          </div>
        </div>
      </section>

      <ServiceDetailModal service={active} onClose={() => setActive(null)} />
    </>
  );
}
