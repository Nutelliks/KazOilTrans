import { useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Station } from '@/types';
import { useTranslation } from '@/i18n';

const PIN_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#101B2C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 22h18"/><path d="M6 18V9a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v9"/><path d="M16 8h2a2 2 0 0 1 2 2v5"/><path d="M6 13h10"/></svg>`;

function createMarkerIcon(): L.DivIcon {
  return L.divIcon({
    className: 'kaz-marker',
    html: `<span style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:#F59E0B;border:2px solid #101B2C;box-shadow:0 2px 6px rgba(16,27,44,.35)">${PIN_SVG}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
}

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useMemo(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 12);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 13 });
  }, [map, points]);
  return null;
}

export interface StationsMapProps {
  stations: Station[];
  className?: string;
}

export function StationsMap({ stations, className = 'h-[420px]' }: StationsMapProps) {
  const { t } = useTranslation();

  const points = useMemo(
    () =>
      stations
        .filter((station) => station.latitude !== null && station.longitude !== null)
        .map((station) => [station.latitude as number, station.longitude as number] as [number, number]),
    [stations],
  );

  const markerIcon = useMemo(() => createMarkerIcon(), []);

  if (points.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-dashed border-surface-300 bg-white px-6 text-center text-sm text-navy-500 ${className}`}
      >
        {t('stations.mapEmpty')}
      </div>
    );
  }

  const center = points[0];

  return (
    <div className={`overflow-hidden rounded-xl border border-surface-300 ${className}`}>
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom={false}
        className="h-full w-full"
        attributionControl
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={points} />
        {stations
          .filter((station) => station.latitude !== null && station.longitude !== null)
          .map((station) => (
            <Marker
              key={station.id}
              position={[station.latitude as number, station.longitude as number]}
              icon={markerIcon}
            >
              <Popup>
                <strong>{station.name}</strong>
                <br />
                <span>{station.address}</span>
                <br />
                <span>
                  {station.city}, {station.region}
                </span>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}
