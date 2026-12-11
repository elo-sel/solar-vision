'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, MapPin } from 'lucide-react';
import { Project } from '@/types/backend';
import { projectService } from '@/services/projectService';
import OverviewPhotoUpload from '@/components/diagnostics/OverviewPhotoUpload';

interface OverviewPhotoPriorityCardProps {
  projectId: string;
}

/**
 * Prioriza o envio da foto de referência da usina inteira logo no início
 * do fluxo de Upload de Dados — antes de qualquer par IR+RGB — para a
 * "Visão Geral da Usina" (Diagnóstico Técnico) já ter o pano de fundo real
 * assim que as primeiras anomalias forem detectadas, em vez de depender de
 * o operador lembrar de enviá-la depois numa tela separada.
 */
const OverviewPhotoPriorityCard: React.FC<OverviewPhotoPriorityCardProps> = ({ projectId }) => {
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    projectService.getRawProject(projectId)
      .then(setProject)
      .catch(error => console.error('Erro ao verificar a foto de referência da usina:', error));
  }, [projectId]);

  if (!project) return null;

  if (project.overviewPhoto) {
    return (
      <div className="bg-green-50 border border-green-100 rounded-2xl p-4 flex items-center gap-3">
        <CheckCircle2 size={18} className="text-green-600 shrink-0" />
        <p className="text-xs font-bold text-green-700">
          Esta usina já tem uma foto de referência cadastrada — a Visão Geral no Diagnóstico Técnico vai usar ela.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-amber-50 border border-amber-100 rounded-[32px] overflow-hidden">
      <div className="px-6 pt-5 flex items-center gap-3">
        <MapPin size={18} className="text-amber-600 shrink-0" />
        <div>
          <h3 className="text-xs font-black text-amber-800 uppercase tracking-widest">Prioridade: Foto de Referência</h3>
          <p className="text-[10px] text-amber-700 font-bold uppercase tracking-widest mt-0.5">Envie antes das imagens térmicas, se ainda não tiver uma para esta usina</p>
        </div>
      </div>
      <OverviewPhotoUpload projectId={projectId} onUploaded={setProject} />
    </div>
  );
};

export default OverviewPhotoPriorityCard;
