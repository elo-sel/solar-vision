'use client';

import React, { useMemo } from 'react';
import { Anomaly } from '@/types/anomalies';
import BoundingBoxMarker from './BoundingBoxMarker';

export interface MosaicImage {
  irUrl: string;
  coordinates?: { lat: number; lng: number };
  anomalies: Anomaly[];
}

interface MosaicGpsScatterProps {
  images: MosaicImage[];
  onSelectAnomaly?: (anomaly: Anomaly) => void;
}

const METERS_PER_DEGREE_LAT = 111320;

/**
 * Espalha as miniaturas das imagens térmicas no espaço, posicionadas pelo
 * GPS relativo entre elas — usado só quando NÃO há foto de referência da
 * usina (MosaicOverviewPhoto), como aproximação melhor que um grid cego.
 *
 * 1° de latitude tem ~111.320m em qualquer lugar do globo; 1° de longitude
 * encolhe conforme a latitude (paralelos ficam mais estreitos perto dos
 * polos) — sem essa correção, uma usina estreita e comprida (comum: várias
 * fileiras de painéis, voo em zigue-zague) fica distorcida ao normalizar
 * direto em graus, e as miniaturas somem numa diagonal amontoada em vez de
 * acompanhar o formato real do terreno.
 */
const MosaicGpsScatter: React.FC<MosaicGpsScatterProps> = ({ images, onSelectAnomaly }) => {
  const geo = useMemo(() => {
    const lats = images.map(img => img.coordinates!.lat);
    const lngs = images.map(img => img.coordinates!.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latRangeDeg = maxLat - minLat || 0.0001;
    const lngRangeDeg = maxLng - minLng || 0.0001;

    const avgLatRad = ((minLat + maxLat) / 2) * (Math.PI / 180);
    const metersPerDegreeLng = METERS_PER_DEGREE_LAT * Math.cos(avgLatRad);
    const widthMeters = lngRangeDeg * metersPerDegreeLng;
    const heightMeters = latRangeDeg * METERS_PER_DEGREE_LAT;
    // Limita o quão extremo o retângulo pode ficar — um voo em linha reta
    // (1 única fileira) tenderia a 0 ou infinito, o que quebraria o layout.
    const aspectRatio = Math.min(4, Math.max(0.25, widthMeters / heightMeters));

    const positions = images.map(img => ({
      ...img,
      xPercent: ((img.coordinates!.lng - minLng) / lngRangeDeg) * 100,
      // Latitude cresce para o norte, mas "top" cresce para baixo na tela — inverte.
      yPercent: (1 - (img.coordinates!.lat - minLat) / latRangeDeg) * 100,
    }));

    return { positions, aspectRatio };
  }, [images]);

  return (
    <div className="relative w-full min-h-[320px]" style={{ aspectRatio: geo.aspectRatio }}>
      {geo.positions.map((img, idx) => (
        <button
          key={img.irUrl}
          type="button"
          onClick={() => onSelectAnomaly?.(img.anomalies[0])}
          className="absolute w-24 h-16 -translate-x-1/2 -translate-y-1/2 rounded-lg overflow-hidden border-2 border-slate-700 hover:border-amber-500 hover:z-10 transition-all shadow-lg"
          style={{ left: `${img.xPercent}%`, top: `${img.yPercent}%` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.irUrl} alt={`Imagem térmica ${idx + 1}`} className="w-full h-full object-cover" />
          {img.anomalies.map(a => (
            <BoundingBoxMarker key={a.id} {...a.boundingBox} severity={a.severity} />
          ))}
          <span className="absolute bottom-0.5 right-0.5 bg-slate-900/80 text-white text-[8px] font-black px-1 rounded">
            {img.anomalies.length}
          </span>
        </button>
      ))}
    </div>
  );
};

export default MosaicGpsScatter;
