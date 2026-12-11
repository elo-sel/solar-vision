// src/utils/mappers.ts
import { Project, BackendAnomaly } from '@/types/backend'; // Tipagem vinda do back
import { SolarPlant, ProjectStatus } from '@/types/plants';
import { Anomaly } from '@/types/anomalies';

export const mapProjectToSolarPlant = (backendProject: Project): SolarPlant => {
  // Mapeamento do currentStep (número) para o enum do Front-end
  const statusMap: Record<number, ProjectStatus> = {
    0: ProjectStatus.RECEBIMENTO_DEMANDA,
    1: ProjectStatus.PROJETO,
    2: ProjectStatus.SUPRIMENTO_LOGISTICA,
    3: ProjectStatus.FASE_PROPOSTA,
    4: ProjectStatus.FASE_PLANEJAMENTO,
    5: ProjectStatus.FASE_EXECUCAO,
    6: ProjectStatus.FASE_ANALISE,
    7: ProjectStatus.FASE_RELATORIO,
    8: ProjectStatus.ENTREGA,
  };

  const status = statusMap[backendProject.currentStep] || ProjectStatus.RECEBIMENTO_DEMANDA;
  const location = backendProject.execution?.location || 'Não informada';

  return {
    id: backendProject.id,
    name: backendProject.name,
    type: backendProject.assetType, // back: assetType -> front: type
    capacityKWp: backendProject.financials?.capacity || 0, // Ajuste de profundidade
    location,
    status,
    // Sub-usinas (BackendSubUnit) têm shape diferente de SolarPlant — mapeamento
    // best-effort até existir um contrato próprio de sub-usina no front.
    subUnits: (backendProject.subUnits || []).map(sub => ({
      id: sub.id,
      name: sub.name,
      type: backendProject.assetType,
      capacityKWp: parseFloat(sub.capacity) || 0,
      location,
      status,
      createdAt: backendProject.timestamps?.createdAt || '',
      updatedAt: backendProject.timestamps?.lastUpdated || '',
    })),
    createdAt: backendProject.timestamps?.createdAt || '',
    updatedAt: backendProject.timestamps?.lastUpdated || '',
  };
};

/**
 * Achata o `timestamps` aninhado retornado pelo back-end (fireorm)
 * para o formato plano esperado pelo contrato Anomaly do front.
 */
export const mapAnomalyToFrontend = (backendAnomaly: BackendAnomaly): Anomaly => {
  return {
    id: backendAnomaly.id,
    code: backendAnomaly.code,
    projectId: backendAnomaly.projectId,
    inspectionId: backendAnomaly.inspectionId,
    detectionSource: backendAnomaly.detectionSource,
    confidence: backendAnomaly.confidence,
    type: backendAnomaly.type,
    deltaT: backendAnomaly.deltaT,
    severity: backendAnomaly.severity,
    status: backendAnomaly.status,
    location: backendAnomaly.location,
    coordinates: backendAnomaly.coordinates,
    irUrl: backendAnomaly.irUrl,
    rgbUrl: backendAnomaly.rgbUrl,
    boundingBox: backendAnomaly.boundingBox,
    affectedArea: backendAnomaly.affectedArea,
    createdAt: backendAnomaly.timestamps?.createdAt,
    updatedAt: backendAnomaly.timestamps?.updatedAt,
  };
};
