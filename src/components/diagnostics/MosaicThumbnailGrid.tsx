'use client';

import React from 'react';
import { Anomaly } from '@/types/anomalies';
import BoundingBoxMarker from './BoundingBoxMarker';
import { MosaicImage } from './MosaicGpsScatter';

interface MosaicThumbnailGridProps {
  images: MosaicImage[];
  onSelectAnomaly?: (anomaly: Anomaly) => void;
}

/**
 * Último fallback da Visão Geral da Usina: grid simples de miniaturas, sem
 * nenhum posicionamento espacial — usado só quando não há nem foto de
 * referência nem GPS completo em todas as imagens.
 */
const MosaicThumbnailGrid: React.FC<MosaicThumbnailGridProps> = ({ images, onSelectAnomaly }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
    {images.map((img, idx) => (
      <button
        key={img.irUrl}
        type="button"
        onClick={() => onSelectAnomaly?.(img.anomalies[0])}
        className="relative aspect-video rounded-lg overflow-hidden border-2 border-slate-700 hover:border-amber-500 transition-all"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img.irUrl} alt={`Imagem térmica ${idx + 1}`} className="w-full h-full object-cover" />
        {img.anomalies.map(a => (
          <BoundingBoxMarker key={a.id} {...a.boundingBox} severity={a.severity} />
        ))}
        <span className="absolute bottom-1 right-1 bg-slate-900/80 text-white text-[9px] font-black px-1.5 py-0.5 rounded">
          {img.anomalies.length}
        </span>
      </button>
    ))}
  </div>
);

export default MosaicThumbnailGrid;
