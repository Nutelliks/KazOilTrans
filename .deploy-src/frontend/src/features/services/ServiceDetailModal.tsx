import { useTranslation } from '@/i18n';
import { localizeField } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { Service } from '@/types';

export interface ServiceDetailModalProps {
  service: Service | null;
  onClose: () => void;
}

export function ServiceDetailModal({ service, onClose }: ServiceDetailModalProps) {
  const { t, lang } = useTranslation();

  if (!service) return null;

  const title = localizeField(service, 'title', lang);
  const summary = localizeField(service, 'summary', lang);
  const description = localizeField(service, 'description', lang);

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description={summary}
      closeLabel={t('common.close')}
      size="md"
      footer={
        service.cta_url ? (
          <a
            href={service.cta_url}
            onClick={onClose}
            className="inline-flex h-11 items-center rounded-md bg-navy px-4 text-sm font-medium text-white transition-colors hover:bg-navy-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2"
          >
            {service.cta_text ?? t('common.details')}
          </a>
        ) : (
          <Button variant="outline" onClick={onClose}>
            {t('common.close')}
          </Button>
        )
      }
    >
      <p className="text-sm leading-relaxed text-navy-600">{description || summary}</p>
    </Modal>
  );
}
