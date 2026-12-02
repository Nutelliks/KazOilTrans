import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useCategories, useProducts } from '@/hooks/useContent';
import { localizeField } from '@/lib/format';
import { PageHero } from '@/components/common/PageHero';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { ProductCard } from '@/features/products/ProductCard';
import { ProductDetailModal } from '@/features/products/ProductDetailModal';
import type { Product } from '@/types';

const PAGE_SIZE = 12;

export function ProductsPage() {
  const { t, lang } = useTranslation();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<Product | null>(null);

  const { data: categories } = useCategories();
  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      search: query || undefined,
      category_id: categoryId ? Number(categoryId) : undefined,
    }),
    [page, query, categoryId],
  );
  const { data, isLoading, isError, refetch } = useProducts(params);

  const items = data?.items ?? [];

  const categoryOptions = (categories ?? []).map((category) => ({
    value: String(category.id),
    label: localizeField(category, 'name', lang),
  }));

  const applySearch = () => {
    setPage(1);
    setQuery(search.trim());
  };

  const resetFilters = () => {
    setSearch('');
    setQuery('');
    setCategoryId('');
    setPage(1);
  };

  return (
    <>
      <PageHero eyebrow={t('products.title')} title={t('products.subtitle')} />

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
              placeholder={t('products.searchPlaceholder')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              wrapperClassName="flex-1"
            />
            <Select
              label={t('products.filterCategory')}
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setPage(1);
              }}
              options={categoryOptions}
              placeholder={t('products.allCategories')}
              wrapperClassName="lg:w-64"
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

          <div className="mt-8">
            <AsyncBoundary
              isLoading={isLoading}
              isError={isError}
              isEmpty={items.length === 0}
              onRetry={() => void refetch()}
              emptyTitle={t('products.emptyTitle')}
              emptyDescription={t('products.emptyText')}
              skeleton={
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <SkeletonCard key={index} />
                  ))}
                </div>
              }
            >
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onDetails={setActive}
                    detailsLabel={t('common.details')}
                  />
                ))}
              </div>
            </AsyncBoundary>
          </div>
        </div>
      </section>

      <ProductDetailModal product={active} onClose={() => setActive(null)} />
    </>
  );
}
