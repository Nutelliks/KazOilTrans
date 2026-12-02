import { useState } from 'react';
import { useTranslation } from '@/i18n';
import { useNews } from '@/hooks/useContent';
import { PageHero } from '@/components/common/PageHero';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { Pagination } from '@/components/ui/Pagination';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { NewsCard } from '@/features/news/NewsCard';

const PAGE_SIZE = 9;

export function NewsPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useNews({ page, page_size: PAGE_SIZE });
  const items = data?.items ?? [];

  return (
    <>
      <PageHero eyebrow={t('news.title')} title={t('news.subtitle')} />

      <section className="section-y">
        <div className="container-page">
          <AsyncBoundary
            isLoading={isLoading}
            isError={isError}
            isEmpty={items.length === 0}
            onRetry={() => void refetch()}
            emptyTitle={t('news.emptyTitle')}
            emptyDescription={t('news.emptyText')}
            skeleton={
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <SkeletonCard key={index} />
                ))}
              </div>
            }
          >
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {items.map((article) => (
                <NewsCard key={article.id} article={article} readMoreLabel={t('news.readMore')} />
              ))}
            </div>
          </AsyncBoundary>

          {data && data.total > 0 ? (
            <div className="mt-10">
              <Pagination
                page={data.page}
                pages={data.pages}
                total={data.total}
                pageSize={data.page_size}
                onPageChange={setPage}
                itemLabel={t('common.total').toLowerCase()}
                pageLabel={t('common.page')}
                ofLabel={t('common.of')}
                prevLabel={t('common.prev')}
                nextLabel={t('common.next')}
              />
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
