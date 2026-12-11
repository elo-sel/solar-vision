import { apiClient } from './api';

// Status persistidos hoje pelo back-end (src/models/inspection.ts). O front
// também usa 'Validação Técnica' em alguns lugares para uma etapa futura
// ainda não modelada no back — por isso Inspection.status abaixo aceita
// string livre em vez de restringir a esses 3 valores.
export type BackendInspectionStatus = 'Aguardando Upload' | 'Em Processamento' | 'Concluída';

export interface Inspection {
  id: string;
  projectId: string;
  unitId?: string; // Hoje usado como substituto do projectId em fluxos legados (ver AGENTS.md)
  unitName: string;
  date: string;
  status: string;
  inspector?: string;
  healthScore?: number;
  criticalAnomalies?: number;
  totalAnomalies?: number;
}

export const inspectionService = {
  /**
   * Lista todas as inspeções do usuário.
   */
  async listInspections(): Promise<Inspection[]> {
    return apiClient('/inspections');
  },

  /**
   * Busca detalhes de uma inspeção.
   */
  async getInspectionById(id: string): Promise<Inspection> {
    return apiClient(`/inspections/${id}`);
  },

  /**
   * Cria uma nova inspeção.
   */
  async createInspection(data: Partial<Inspection>): Promise<Inspection> {
    return apiClient('/inspections', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  /**
   * Atualiza o status de processamento da inspeção no back-end (ex: ao
   * concluir o upload e disparar a IA).
   */
  async updateStatus(id: string, status: BackendInspectionStatus): Promise<Inspection> {
    return apiClient(`/inspections/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }
};
