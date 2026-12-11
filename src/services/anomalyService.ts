import { apiClient } from './api';
import { Anomaly, AnomalyStatus } from '@/types/anomalies';
import { BackendAnomaly } from '@/types/backend';
import { mapAnomalyToFrontend } from '@/utils/mappers';

export const anomalyService = {
  /**
   * Lista anomalias de um projeto específico.
   */
  async getAnomaliesByProject(projectId: string): Promise<Anomaly[]> {
    const anomalies: BackendAnomaly[] = await apiClient(`/projects/${projectId}/anomalies`);
    return anomalies.map(mapAnomalyToFrontend);
  },

  /**
   * Busca o detalhe de uma anomalia específica (tela de detalhe do Diagnóstico Técnico).
   */
  async getById(inspectionId: string, anomalyId: string): Promise<Anomaly> {
    const anomaly: BackendAnomaly = await apiClient(`/inspections/${inspectionId}/anomalies/${anomalyId}`);
    return mapAnomalyToFrontend(anomaly);
  },

  /**
   * Valida (ou marca como Falso Positivo) uma anomalia sugerida pela IA.
   * A primeira validação de um projeto conclui "Análise das Imagens" e
   * inicia "Elaboração do Relatório" no lifecycle do projeto.
   * `anomalies` é subcoleção de `inspections` no back — por isso precisa do inspectionId.
   */
  async updateStatus(inspectionId: string, anomalyId: string, status: AnomalyStatus): Promise<Anomaly> {
    const anomaly: BackendAnomaly = await apiClient(`/inspections/${inspectionId}/anomalies/${anomalyId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return mapAnomalyToFrontend(anomaly);
  }
};
