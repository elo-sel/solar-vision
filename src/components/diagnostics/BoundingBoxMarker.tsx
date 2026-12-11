import React from 'react';
import { Severity } from '@/types/anomalies';

// Mesmas cores do SeverityBadge (Regra 2 do AGENTS.md) — fonte única de
// verdade para a cor semântica de cada severidade em toda a aplicação.
export const SEVERITY_MARKER_COLOR: Record<Severity, string> = {
  'Crítico': '#ff4d4f',
  'Médio': '#fa8c16',
  'Baixo': '#fadb14',
};

interface BoundingBoxMarkerProps {
  x: number;
  y: number;
  width: number;
  height: number;
  severity: Severity;
}

/**
 * Marcador preciso e minimalista (referência: anotações do próprio Roboflow
 * Universe) — sem glow, sem label flutuante, cor pela severidade da anomalia
 * (Regra 2) em vez de uma cor fixa. Usado tanto no detalhe de uma anomalia
 * (AnomalyVisualizer) quanto na Visão Geral da Usina (PlantMosaicView).
 */
const BoundingBoxMarker: React.FC<BoundingBoxMarkerProps> = ({ x, y, width, height, severity }) => {
  const color = SEVERITY_MARKER_COLOR[severity] ?? SEVERITY_MARKER_COLOR['Baixo'];

  return (
    <div
      data-testid="bounding-box"
      className="absolute pointer-events-none"
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        width: `${width * 100}%`,
        height: `${height * 100}%`,
        border: `2px solid ${color}`,
        boxShadow: `0 0 3px ${color}, 0 0 1px rgba(0,0,0,0.6)`,
        zIndex: 10,
      }}
    />
  );
};

export default BoundingBoxMarker;
