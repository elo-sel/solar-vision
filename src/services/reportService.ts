import { apiClient } from './api';
import { Project, BackendAnomaly } from '@/types/backend';

export interface ReportPackage {
  project: Project;
  anomalies: BackendAnomaly[]; // Já filtrado pelo back (Regra 10: sem Pendente/Falso Positivo)
  summary: {
    counts: { critical: number; medium: number; low: number };
    totalAnomalies: number;
  };
}

export const reportService = {
  /**
   * Busca o pacote de dados reais (projeto + anomalias validadas + resumo)
   * para montar o Painel de Relatórios — substitui os mocks/localStorage
   * usados anteriormente.
   */
  async getReportPackage(projectId: string): Promise<ReportPackage> {
    return apiClient(`/projects/${projectId}/report-package`);
  },

  /**
   * Marca o relatório do projeto como gerado/salvo (Painel de Relatórios).
   * Conclui "Elaboração do Relatório" e marca "Entrega Final" no lifecycle.
   */
  async markReportGenerated(projectId: string): Promise<void> {
    await apiClient(`/projects/${projectId}/report-generated`, {
      method: 'POST',
    });
  }
};
