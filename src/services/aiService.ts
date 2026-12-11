import { apiClient } from './api';
import { BackendAnomaly } from '@/types/backend';

export interface AIInvokeResult {
  message: string;
  count: number;
  anomalies: BackendAnomaly[];
}

/**
 * Serviço para comunicação com o pipeline de Inteligência Artificial.
 */
export const aiService = {
  /**
   * Envia o par de imagens sincronizadas (Regra 5 do AGENTS.md) para
   * análise e detecção de anomalias. A IA roda sobre o canal térmico (IR);
   * o canal visual (RGB) é armazenado para exibição pareada no Digital Twin.
   * As anomalias detectadas são criadas como subcoleção da inspeção.
   * @param inspectionId ID da inspeção vinculada
   * @param irFile Arquivo termográfico (Infravermelho)
   * @param rgbFile Arquivo visual (RGB)
   */
  async invokeAI(inspectionId: string, irFile: File, rgbFile: File): Promise<AIInvokeResult> {
    const formData = new FormData();
    formData.append('irImage', irFile);
    formData.append('rgbImage', rgbFile);

    return apiClient(`/ai/invoke/${inspectionId}`, {
      method: 'POST',
      body: formData,
    });
  }
};
