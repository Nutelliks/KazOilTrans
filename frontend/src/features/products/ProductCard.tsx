import { useTranslation } from '@/i18n';
import { localizeField } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Product } from '@/types';

export interface ProductCardProps {
  product: Product;
  onDetails: (product: Product) => void;
  detailsLabel: string;
}

export function ProductCard({ product, onDetails, detailsLabel }: ProductCardProps) {
  const { t, lang } = useTranslation();
  const name = localizeField(product, 'name', lang);
  const description = localizeField(product, 'description', lang);
  const categoryName = localizeField(
    { name: product.category_name ?? '' },
    'name',
    lang,
  );

  return (
    <article className="card-surface flex h-full flex-col p-5 transition-shadow duration-200 hover:shadow-card-hover">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-navy">{name}</h3>
        {categoryName ? <Badge tone="accent">{categoryName}</Badge> : null}
      </div>

      {description ? (
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-navy-500">{description}</p>
      ) : null}

      {Object.keys(product.specs ?? {}).length > 0 ? (
        <dl className="mt-4 space-y-1.5 border-t border-surface-200 pt-4">
          {Object.entries(product.specs).slice(0, 3).map(([key, value]) => (
            <div key={key} className="flex justify-between gap-3 text-xs">
              <dt className="text-navy-400">{key}</dt>
              <dd className="text-right font-medium text-navy-700">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <p className="mt-4 text-xs text-navy-400">{t('products.priceNote')}</p>

      <div className="mt-auto pt-4">
        <Button variant="outline" size="sm" onClick={() => onDetails(product)}>
          {detailsLabel}
        </Button>
      </div>
    </article>
  );
}
