'use client';

import React, { useMemo } from 'react';
import { Anomaly } from '@/types/anomalies';
import { OverviewPhoto } from '@/types/backend';
import { anomalyDisplayCode } from '@/utils/formatters';
import { projectGpsToImage } from '@/utils/cameraProjection';
import { SEVERITY_MARKER_COLOR } from './BoundingBoxMarker';

interface MosaicOverviewPhotoProps {
  overviewPhoto: OverviewPhoto;
  anomalies: Anomaly[];
  onSelectAnomaly?: (anomaly: Anomaly) => void;
}

/**
 * Visão geral "de verdade" da usina: a foto aérea real do terreno inteiro,
 * com cada anomalia projetada na posição correta em cima dela — calculada
 * a partir do GPS da anomalia e da pose da câmera no momento da captura
 * (ver utils/cameraProjection.ts). Anomalias sem GPS, ou cuja projeção cai
 * fora do enquadramento dessa foto específica, não aparecem aqui (contadas
 * à parte) — nenhum marcador é inventado.
 */
const MosaicOverviewPhoto: React.FC<MosaicOverviewPhotoProps> = ({ overviewPhoto, anomalies, onSelectAnomaly }) => {
  const { withGps, projected } = useMemo(() => {
    const withGpsCount = anomalies.filter(a => !!a.coordinates).length;
    const points = anomalies
      .filter(a => a.coordinates)
      .map(anomaly => {
        const pos = projectGpsToImage(overviewPhoto.pose, anomaly.coordinates!.lat, anomaly.coordinates!.lng);
        return pos ? { anomaly, ...pos } : null;
      })
      .filter((p): p is { anomaly: Anomaly; xPercent: number; yPercent: number } => p !== null);
    return { withGps: withGpsCount, projected: points };
  }, [overviewPhoto, anomalies]);

  const outOfFrameCount = withGps - projected.length;
  const noGpsCount = anomalies.length - withGps;

  return (
    <div className="space-y-2">
      <div className="relative w-full" style={{ aspectRatio: overviewPhoto.pose.imageWidth / overviewPhoto.pose.imageHeight }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={overviewPhoto.url} alt="Visão aérea da usina" className="w-full h-full object-contain rounded-lg" />
        {projected.map(({ anomaly, xPercent, yPercent }) => (
          <button
            key={anomaly.id}
            type="button"
            onClick={() => onSelectAnomaly?.(anomaly)}
            title={`${anomalyDisplayCode(anomaly)} — ${anomaly.type}`}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow-lg hover:scale-150 transition-transform"
            style={{
              left: `${xPercent}%`,
              top: `${yPercent}%`,
              backgroundColor: SEVERITY_MARKER_COLOR[anomaly.severity],
            }}
          />
        ))}
      </div>

      {(outOfFrameCount > 0 || noGpsCount > 0) && (
        <p className="text-[10px] text-slate-500 italic px-1">
          {outOfFrameCount > 0 && `${outOfFrameCount} anomalia(s) fora do enquadramento desta foto`}
          {outOfFrameCount > 0 && noGpsCount > 0 && ' · '}
          {noGpsCount > 0 && `${noGpsCount} anomalia(s) sem GPS`}
        </p>
      )}
    </div>
  );
};

export default MosaicOverviewPhoto;
