import { useTranslation } from '@/i18n';
import { localizeField } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import type { Product } from '@/types';

export interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  const { t, lang } = useTranslation();

  if (!product) return null;

  const name = localizeField(product, 'name', lang);
  const description = localizeField(product, 'description', lang);
  const categoryName = localizeField({ name: product.category_name ?? '' }, 'name', lang);
  const specs = Object.entries(product.specs ?? {});

  return (
    <Modal
      open
      onClose={onClose}
      title={name}
      description={categoryName || undefined}
      closeLabel={t('common.close')}
      size="md"
    >
      <div className="space-y-5">
        {categoryName ? <Badge tone="accent">{categoryName}</Badge> : null}

        {description ? (
          <p className="text-sm leading-relaxed text-navy-600">{description}</p>
        ) : null}

        <div>
          <h3 className="text-sm font-semibold text-navy">{t('products.specsTitle')}</h3>
          {specs.length === 0 ? (
            <p className="mt-2 text-sm text-navy-400">{t('products.noSpecs')}</p>
          ) : (
            <dl className="mt-3 divide-y divide-surface-200 rounded-lg border border-surface-200">
              {specs.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                  <dt className="text-navy-500">{key}</dt>
                  <dd className="text-right font-medium text-navy-800">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <p className="rounded-lg bg-surface-100 p-3 text-xs leading-relaxed text-navy-600">
          {t('products.priceNote')}
        </p>
      </div>
    </Modal>
  );
}
