import { ArrowRight } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { localizeField } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Service } from '@/types';

export interface ServiceCardProps {
  service: Service;
  index: number;
  onDetails: (service: Service) => void;
  detailsLabel: string;
}

export function ServiceCard({ service, index, onDetails, detailsLabel }: ServiceCardProps) {
  const { t, lang } = useTranslation();
  const title = localizeField(service, 'title', lang);
  const summary = localizeField(service, 'summary', lang);

  return (
    <article className="card-surface relative flex h-full flex-col p-6 transition-shadow duration-200 hover:shadow-card-hover">
      <span className="text-3xl font-bold tracking-tight text-surface-300">
        {String(index + 1).padStart(2, '0')}
      </span>

      <h3 className="mt-3 text-lg font-semibold text-navy">{title}</h3>
      {summary ? <p className="mt-2 text-sm leading-relaxed text-navy-500">{summary}</p> : null}

      <div className="mt-4">
        <Badge tone={service.is_published ? 'success' : 'neutral'}>
          {service.is_published ? t('common.published') : t('common.unpublished')}
        </Badge>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
        <Button variant="outline" size="sm" onClick={() => onDetails(service)}>
          {detailsLabel}
        </Button>
        {service.cta_url ? (
          <a
            href={service.cta_url}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy transition-colors hover:text-navy-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            {service.cta_text ?? t('common.details')}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </a>
        ) : null}
      </div>
    </article>
  );
}
