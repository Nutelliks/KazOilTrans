import { MapPin } from 'lucide-react';
import { VerificationBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import type { Station } from '@/types';

export interface StationCardProps {
  station: Station;
  onDetails: (station: Station) => void;
  detailsLabel: string;
}

export function StationCard({ station, onDetails, detailsLabel }: StationCardProps) {
  return (
    <article className="card-surface flex h-full flex-col p-5 transition-shadow duration-200 hover:shadow-card-hover">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-navy">{station.name}</h3>
        <VerificationBadge status={station.verification_status} />
      </div>

      <address className="mt-3 flex items-start gap-2 text-sm not-italic text-navy-500">
        <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
        <span>
          {station.address}
          <br />
          <span className="text-navy-400">
            {station.city}, {station.region}
          </span>
        </span>
      </address>

      {station.description ? (
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-navy-500">{station.description}</p>
      ) : null}

      <div className="mt-auto pt-4">
        <Button variant="outline" size="sm" onClick={() => onDetails(station)}>
          {detailsLabel}
        </Button>
      </div>
    </article>
  );
}
