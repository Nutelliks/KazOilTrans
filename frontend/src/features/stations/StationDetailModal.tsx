import { MapPin } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { Modal } from '@/components/ui/Modal';
import { VerificationBadge } from '@/components/common/StatusBadge';
import type { Station } from '@/types';

export interface StationDetailModalProps {
  station: Station | null;
  onClose: () => void;
}

export function StationDetailModal({ station, onClose }: StationDetailModalProps) {
  const { t } = useTranslation();

  if (!station) return null;

  const note =
    station.verification_status === 'VERIFIED'
      ? t('stations.verifiedNote')
      : station.verification_status === 'PENDING'
        ? t('stations.pendingNote')
        : t('stations.unverifiedNote');

  return (
    <Modal
      open
      onClose={onClose}
      title={station.name}
      description={`${station.city}, ${station.region}`}
      closeLabel={t('common.close')}
      size="md"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <VerificationBadge status={station.verification_status} />
          <span className="text-xs text-navy-400">{note}</span>
        </div>

        <div className="flex items-start gap-3 rounded-lg bg-surface-100 p-4">
          <MapPin aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber" />
          <div>
            <p className="text-sm font-medium text-navy">{t('common.address')}</p>
            <p className="mt-0.5 text-sm text-navy-600">{station.address}</p>
            <p className="mt-1 text-sm text-navy-500">
              {station.city}, {station.region}
            </p>
          </div>
        </div>

        {station.description ? (
          <div>
            <p className="text-sm font-medium text-navy">{t('common.description')}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{station.description}</p>
          </div>
        ) : null}

        <div className="text-sm text-navy-500">
          <p className="font-medium text-navy">
            {station.latitude !== null && station.longitude !== null
              ? `${t('common.latitude')} / ${t('common.longitude')}`
              : t('stations.coordinatesMissing')}
          </p>
          <p className="mt-1">
            {station.latitude !== null && station.longitude !== null
              ? `${station.latitude}, ${station.longitude}`
              : '—'}
          </p>
        </div>
      </div>
    </Modal>
  );
}
