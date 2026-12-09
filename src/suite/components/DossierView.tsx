import React from 'react';
import {
  MapPin,
  Calendar,
  Users,
  Car,
  Utensils,
  Building2,
  Image as ImageIcon,
  Check,
  X as XIcon,
  Mail,
} from 'lucide-react';
import { GalleryPhoto, SuiteItinerary } from '../types';
import { PRESET_GALLERY_PHOTOS, resolveGalleryPhoto } from '../data/presetGallery';

interface DossierViewProps {
  itinerary: SuiteItinerary;
  customPhotos: GalleryPhoto[];
  onAssignPhotoToDay: (dayNumber: number, photo: GalleryPhoto) => void;
  onInquireHotelForDay: (dayNumber: number) => void;
}

export const DossierView: React.FC<DossierViewProps> = ({
  itinerary,
  customPhotos,
  onAssignPhotoToDay,
  onInquireHotelForDay,
}) => {
  const allPhotos = [...customPhotos, ...PRESET_GALLERY_PHOTOS];
  const totalEstimated = itinerary.days.reduce((s, d) => s + Number(d.estimatedCost || 0), 0);

  // Project circuit stops onto a clean offline SVG canvas (works in remote areas without map tiles)
  const stops =
    itinerary.routeStops && itinerary.routeStops.length > 0
      ? itinerary.routeStops
      : itinerary.days.map((d, i) => ({
          code: d.destination.slice(0, 3).toUpperCase(),
          name: d.destination,
          lat: 7.5 - i * 0.25,
          lng: 80.2 + (i % 2 === 0 ? 0.4 : -0.2),
          day: d.dayNumber,
        }));

  const lats = stops.map((s) => s.lat);
  const lngs = stops.map((s) => s.lng);
  const minLat = Math.min(...lats, 5.9);
  const maxLat = Math.max(...lats, 8.3);
  const minLng = Math.min(...lngs, 79.6);
  const maxLng = Math.max(...lngs, 81.8);

  const projectPoint = (lat: number, lng: number) => {
    const x = 36 + ((lng - minLng) / Math.max(0.2, maxLng - minLng)) * 228;
    const y = 174 - ((lat - minLat) / Math.max(0.2, maxLat - minLat)) * 138;
    return { x, y };
  };

  const projectedStops = stops.map((s) => ({ ...s, ...projectPoint(s.lat, s.lng) }));
  const polylinePoints = projectedStops.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="space-y-6">
      {/* Executive Dossier Masthead + Offline Circuit Route Map */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1.5">
                Executive Circuit Dossier · {itinerary.referenceCode}
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
                {itinerary.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
                {itinerary.overview}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Travelers
                </div>
                <div className="text-sm font-semibold tabular-nums mt-0.5">{itinerary.pax} Pax</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Window
                </div>
                <div className="text-sm font-semibold tabular-nums mt-0.5">
                  {itinerary.days.length} Days
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Car className="w-3.5 h-3.5" /> Fleet
                </div>
                <div className="text-xs font-semibold mt-0.5 truncate" title={itinerary.vehicleType}>
                  {itinerary.vehicleType || 'Private Touring Van'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Est. Circuit Cost</div>
                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                  {itinerary.currency} {totalEstimated.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Offline-Ready SVG Circuit Route Map */}
          <div className="lg:col-span-5 bg-slate-950 text-white p-5 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>Offline Circuit Vector Map</span>
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {projectedStops.length} Waypoints
              </span>
            </div>

            <svg
              viewBox="0 0 300 205"
              className="w-full h-48 rounded-xl bg-slate-900 border border-slate-800"
              role="img"
              aria-label="Circuit route map"
            >
              {/* Subtle topographic grid */}
              <g stroke="#1e293b" strokeWidth="0.75">
                <line x1="0" y1="50" x2="300" y2="50" />
                <line x1="0" y1="100" x2="300" y2="100" />
                <line x1="0" y1="150" x2="300" y2="150" />
                <line x1="75" y1="0" x2="75" y2="205" />
                <line x1="150" y1="0" x2="150" y2="205" />
                <line x1="225" y1="0" x2="225" y2="205" />
              </g>

              {projectedStops.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  points={polylinePoints}
                />
              )}

              {projectedStops.map((stop, idx) => (
                <g key={`${stop.code}-${idx}`}>
                  <circle cx={stop.x} cy={stop.y} r="5.5" fill="#059669" stroke="#ecfdf5" strokeWidth="1.5" />
                  <text
                    x={stop.x + 8}
                    y={stop.y + 3}
                    fill="#e2e8f0"
                    fontSize="9"
                    fontWeight="600"
                  >
                    {stop.code} (D{stop.day})
                  </text>
                </g>
              ))}
            </svg>

            <div className="mt-2.5 text-[11px] text-slate-400 truncate">
              Route: {stops.map((s) => s.name).join(' → ')}
            </div>
          </div>
        </div>
      </div>

      {/* Day-by-Day Editorial Dossier Cards (Single Elevation, No Nested Cards) */}
      <div className="space-y-4">
        {itinerary.days.map((day) => {
          const photo = resolveGalleryPhoto(day.photoId, customPhotos);
          return (
            <article
              key={day.dayNumber}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12"
            >
              <div className="md:col-span-4 bg-slate-100 dark:bg-slate-950 relative min-h-[200px]">
                {photo ? (
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    className="w-full h-full object-cover min-h-[200px] max-h-72"
                  />
                ) : (
                  <div className="w-full h-full min-h-[200px] flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                    <ImageIcon className="w-8 h-8 mb-2" />
                    <span className="text-xs">No destination photo assigned</span>
                  </div>
                )}

                <div className="p-2.5 bg-slate-950/85 text-white flex items-center justify-between gap-2 md:absolute md:bottom-0 md:left-0 md:right-0">
                  <span className="text-[11px] font-medium truncate">
                    {photo ? photo.title : 'Assign Gallery Photo'}
                  </span>
                  <select
                    aria-label={`Assign photo to Day ${day.dayNumber}`}
                    value={day.photoId || ''}
                    onChange={(e) => {
                      const chosen = allPhotos.find((p) => p.id === e.target.value);
                      if (chosen) onAssignPhotoToDay(day.dayNumber, chosen);
                    }}
                    className="bg-slate-800 text-white text-[11px] rounded-md px-2 py-1 border border-slate-700 max-w-[145px] cursor-pointer"
                  >
                    <option value="">Pick photo...</option>
                    {allPhotos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.destination} — {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 tabular-nums">
                      Day {day.dayNumber} · {day.destination} {day.date ? `· ${day.date}` : ''}
                    </div>
                    <div className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                      Est. {itinerary.currency} {Number(day.estimatedCost || 0).toLocaleString()}
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
                    {day.title}
                  </h3>

                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">Morning: </span>
                      {day.morning}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">Afternoon: </span>
                      {day.afternoon}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">Evening: </span>
                      {day.evening}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {day.accommodation || 'TBD'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-slate-400" />
                      {day.meals}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-slate-400" />
                      {day.transport}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInquireHotelForDay(day.dayNumber)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <Mail className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Check Rates / Inquire</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Inclusions & Exclusions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
            Circuit Inclusions
          </h4>
          <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
            {itinerary.inclusions.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
            Exclusions
          </h4>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
            {itinerary.exclusions.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <XIcon className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
