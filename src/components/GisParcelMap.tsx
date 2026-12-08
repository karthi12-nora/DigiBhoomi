import L from 'leaflet';
import { Layers, MapPin, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { LandClassificationCategory, LandRecordDetailResponse, Language } from '../types/digibhoomi.ts';

interface GisParcelMapProps {
  records: LandRecordDetailResponse[];
  selectedId: string | null;
  onSelectParcel: (recordId: string) => void;
  language: Language;
  heightClass?: string;
}

function getClassificationColor(cat: LandClassificationCategory): string {
  switch (cat) {
    case 'PRIVATE_PATTA':
      return '#15803D';
    case 'GOVERNMENT_LAND':
      return '#1D4ED8';
    case 'PORAMBOKE_LAND':
      return '#B45309';
    case 'VERIFICATION_REQUIRED':
      return '#B91C1C';
    default:
      return '#475569';
  }
}

export function GisParcelMap({
  records,
  selectedId,
  onSelectParcel,
  language,
  heightClass = 'h-[440px]',
}: GisParcelMapProps) {
  const t = TRANSLATIONS[language];
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [baseLayer, setBaseLayer] = useState<'street' | 'satellite'>('street');
  const [clickedCoord, setClickedCoord] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [11.1271, 78.6569],
      zoom: 7,
      zoomControl: true,
    });

    const street = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });
    street.addTo(map);
    tileLayerRef.current = street;

    const group = L.layerGroup().addTo(map);
    layerGroupRef.current = group;

    map.on('click', (e: L.LeafletMouseEvent) => {
      setClickedCoord({ lat: Number(e.latlng.lat.toFixed(5)), lng: Number(e.latlng.lng.toFixed(5)) });
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const nextLayer =
      baseLayer === 'satellite'
        ? L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            { attribution: 'Tiles &copy; Esri', maxZoom: 18 }
          )
        : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
          });
    nextLayer.addTo(map);
    tileLayerRef.current = nextLayer;
  }, [baseLayer]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    for (const item of records) {
      const r = item.record;
      const color = getClassificationColor(r.classificationCategory);
      const isSelected = r.id === selectedId;

      const poly = L.polygon(r.polygonCoords, {
        color: isSelected ? '#0F172A' : color,
        weight: isSelected ? 3 : 2,
        fillColor: color,
        fillOpacity: isSelected ? 0.45 : 0.28,
      });

      const marker = L.circleMarker([r.latitude, r.longitude], {
        radius: isSelected ? 8 : 6,
        color: '#FFFFFF',
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      });

      const popupEl = document.createElement('div');
      popupEl.style.fontFamily = "'Public Sans', sans-serif";
      popupEl.style.minWidth = '190px';

      const titleEl = document.createElement('div');
      titleEl.style.fontWeight = '700';
      titleEl.style.fontSize = '13px';
      titleEl.style.color = '#0F172A';
      titleEl.textContent = `${r.village} · Survey ${r.surveyNumber}/${r.subdivisionNumber}`;

      const locEl = document.createElement('div');
      locEl.style.fontSize = '12px';
      locEl.style.color = '#475569';
      locEl.style.marginTop = '2px';
      locEl.textContent = `${r.taluk}, ${r.district}`;

      const classEl = document.createElement('div');
      classEl.style.fontSize = '11px';
      classEl.style.color = color;
      classEl.style.fontWeight = '600';
      classEl.style.marginTop = '4px';
      classEl.textContent = r.recordedClassificationLabel;

      const noteEl = document.createElement('div');
      noteEl.style.fontSize = '11px';
      noteEl.style.color = '#64748B';
      noteEl.style.marginTop = '4px';
      noteEl.textContent = 'Indicative demonstration boundary';

      popupEl.append(titleEl, locEl, classEl, noteEl);

      poly.bindPopup(popupEl);
      marker.bindPopup(popupEl.cloneNode(true) as HTMLElement);

      const handleClick = () => {
        onSelectParcel(r.id);
      };
      poly.on('click', handleClick);
      marker.on('click', handleClick);

      poly.addTo(group);
      marker.addTo(group);

      if (isSelected) {
        map.setView([r.latitude, r.longitude], 15, { animate: true });
        marker.openPopup();
      }
    }

    if (!selectedId && records.length > 0) {
      const bounds = L.latLngBounds(records.map((x) => [x.record.latitude, x.record.longitude] as [number, number]));
      map.fitBounds(bounds.pad(0.25), { maxZoom: 12 });
    }
  }, [records, selectedId, onSelectParcel]);

  return (
    <div className="border border-slate-200 bg-white rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-sm bg-green-700 inline-block" aria-hidden="true" />
            {language === 'ta' ? 'தனியார் பட்டா' : 'Private / Patta'}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-700 inline-block" aria-hidden="true" />
            {language === 'ta' ? 'அரசு நிலம்' : 'Government Land'}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-700 inline-block" aria-hidden="true" />
            {language === 'ta' ? 'புறம்போக்கு' : 'Poramboke (Exact Type)'}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-700 inline-block" aria-hidden="true" />
            {language === 'ta' ? 'சரிபார்ப்பு தேவை' : 'Verification Required'}
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-md">
          <button
            type="button"
            onClick={() => setBaseLayer('street')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              baseLayer === 'street' ? 'bg-emerald-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {language === 'ta' ? 'சாலை வரைபடம்' : 'Street Map'}
          </button>
          <button
            type="button"
            onClick={() => setBaseLayer('satellite')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              baseLayer === 'satellite' ? 'bg-emerald-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {language === 'ta' ? 'செயற்கைக்கோள்' : 'Satellite'}
          </button>
        </div>
      </div>

      <div ref={mapContainerRef} className={`w-full ${heightClass} bg-slate-100 z-0`} />

      <div className="px-4 py-2.5 border-t border-slate-200 bg-amber-50/70 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
        <div className="flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{t.gisDisclaimer}</span>
        </div>
        {clickedCoord && (
          <span className="font-mono text-xs text-slate-700 inline-flex items-center gap-1 shrink-0">
            <MapPin className="w-3.5 h-3.5 text-emerald-800" />
            {clickedCoord.lat}, {clickedCoord.lng}
          </span>
        )}
      </div>
    </div>
  );
}
