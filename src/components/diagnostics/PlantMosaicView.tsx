'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Anomaly } from '@/types/anomalies';
import { Project } from '@/types/backend';
import { projectService } from '@/services/projectService';
import { useUI } from '@/hooks/useUI';
import { MapPin, Grid3x3, Image as ImageIcon } from 'lucide-react';
import MosaicGpsScatter, { MosaicImage } from './MosaicGpsScatter';
import MosaicThumbnailGrid from './MosaicThumbnailGrid';
import MosaicOverviewPhoto from './MosaicOverviewPhoto';
import OverviewPhotoUpload from './OverviewPhotoUpload';

interface PlantMosaicViewProps {
  projectId: string;
  anomalies: Anomaly[];
  onSelectAnomaly?: (anomaly: Anomaly) => void;
}

/**
 * Agrupa as anomalias pela imagem térmica de origem (irUrl) — várias
 * anomalias podem vir da mesma captura, e cada imagem vira uma "peça" do
 * mosaico com todos os seus marcadores desenhados juntos.
 */
const groupByImage = (anomalies: Anomaly[]): MosaicImage[] => {
  const byUrl = new Map<string, MosaicImage>();

  anomalies.forEach(anomaly => {
    if (!anomaly.irUrl) return;
    const existing = byUrl.get(anomaly.irUrl);
    if (existing) {
      existing.anomalies.push(anomaly);
      if (!existing.coordinates && anomaly.coordinates) existing.coordinates = anomaly.coordinates;
    } else {
      byUrl.set(anomaly.irUrl, { irUrl: anomaly.irUrl, coordinates: anomaly.coordinates, anomalies: [anomaly] });
    }
  });

  return Array.from(byUrl.values());
};

/**
 * Visão geral da usina (Diagnóstico Técnico), em ordem de preferência:
 * 1. Foto aérea de referência real (MosaicOverviewPhoto) — cada anomalia
 *    projetada na posição correta, usando a pose da câmera (GPS + altitude
 *    + ângulo do gimbal) extraída do XMP da DJI. É o que o usuário pediu.
 * 2. Sem foto de referência, mas com GPS em todas as imagens térmicas:
 *    miniaturas espalhadas por posição relativa (MosaicGpsScatter).
 * 3. Sem nenhum dos dois: grid simples de miniaturas (MosaicThumbnailGrid).
 * Nunca fica vazia ou quebrada por falta de dado — cada nível degrada pro
 * próximo.
 */
const PlantMosaicView: React.FC<PlantMosaicViewProps> = ({ projectId, anomalies, onSelectAnomaly }) => {
  const { viewMode } = useUI();
  const [project, setProject] = useState<Project | null>(null);
  const [showReplacePrompt, setShowReplacePrompt] = useState(false);

  useEffect(() => {
    projectService.getRawProject(projectId)
      .then(setProject)
      .catch(error => console.error('Erro ao carregar a foto de referência da usina:', error));
  }, [projectId]);

  const images = useMemo(() => groupByImage(anomalies), [anomalies]);
  const overviewPhoto = project?.overviewPhoto;
  const hasFullGeoCoverage = images.length > 1 && images.every(img => img.coordinates);

  const modeLabel = overviewPhoto
    ? 'Foto de referência real'
    : hasFullGeoCoverage
      ? 'Posicionamento por GPS'
      : 'Mosaico (sem GPS disponível)';

  const handleReplaced = (updated: Project) => {
    setProject(updated);
    setShowReplacePrompt(false);
  };

  return (
    <div className="relative w-full h-full bg-slate-950 rounded-2xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col">
      <div className="p-4 flex justify-between items-center border-b border-slate-800 shrink-0">
        <h4 className="text-xs font-black text-white uppercase tracking-widest flex items-center">
          {overviewPhoto ? (
            <ImageIcon size={14} className="mr-2 text-amber-500" />
          ) : hasFullGeoCoverage ? (
            <MapPin size={14} className="mr-2 text-amber-500" />
          ) : (
            <Grid3x3 size={14} className="mr-2 text-slate-400" />
          )}
          Visão Geral da Usina
        </h4>
        <div className="flex items-center gap-3">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
            {modeLabel}{!overviewPhoto && ` · ${images.length} imagem(ns)`}
          </span>
          {/* Antes de ter esse botão, uma vez enviada a foto de referência ficava fixa
              pra sempre — sem jeito de trocar sem mexer no Firestore direto. */}
          {overviewPhoto && viewMode === 'operator' && (
            <button
              type="button"
              onClick={() => setShowReplacePrompt(v => !v)}
              className="text-[9px] font-black text-amber-500 uppercase tracking-widest hover:text-amber-400 underline underline-offset-2"
            >
              {showReplacePrompt ? 'Cancelar' : 'Substituir Foto'}
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {overviewPhoto && showReplacePrompt ? (
          <OverviewPhotoUpload projectId={projectId} onUploaded={handleReplaced} />
        ) : overviewPhoto ? (
          <MosaicOverviewPhoto overviewPhoto={overviewPhoto} anomalies={anomalies} onSelectAnomaly={onSelectAnomaly} />
        ) : images.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-500 text-sm italic">
            <p>Nenhuma imagem térmica disponível para montar a visão geral.</p>
          </div>
        ) : hasFullGeoCoverage ? (
          <MosaicGpsScatter images={images} onSelectAnomaly={onSelectAnomaly} />
        ) : (
          <MosaicThumbnailGrid images={images} onSelectAnomaly={onSelectAnomaly} />
        )}
      </div>

      {!overviewPhoto && viewMode === 'operator' && project && (
        <div className="border-t border-slate-800 shrink-0">
          <OverviewPhotoUpload projectId={projectId} onUploaded={setProject} />
        </div>
      )}
    </div>
  );
};

export default PlantMosaicView;
