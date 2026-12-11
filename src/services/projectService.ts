import { apiClient } from './api';
import { Project, LayoutExtractionResult } from '@/types/backend';
import { SolarPlant } from '@/types/plants';
import { mapProjectToSolarPlant } from '@/utils/mappers';

/**
 * Serviço para gestão de Projetos (Usinas) integrado ao back-end.
 */
export const projectService = {
  /**
   * Lista todos os projetos acessíveis pelo usuário logado.
   * Aplica o filtro de plantAccess no back-end.
   */
  async listProjects(): Promise<SolarPlant[]> {
    const projects: Project[] = await apiClient('/projects');
    return projects.map(mapProjectToSolarPlant);
  },

  /**
   * Busca detalhes de um projeto específico.
   */
  async getProjectById(id: string): Promise<SolarPlant> {
    const project: Project = await apiClient(`/projects/${id}`);
    return mapProjectToSolarPlant(project);
  },

  /**
   * Cria um novo projeto no Firestore.
   */
  async createProject(data: { name: string, assetType: string }): Promise<SolarPlant> {
    const project: Project = await apiClient('/projects', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return mapProjectToSolarPlant(project);
  },

  /**
   * Busca o projeto no formato bruto do back-end (sem mapeamento),
   * usado para restaurar o wizard (ex: currentStep) ao reabrir um projeto.
   */
  async getRawProject(id: string): Promise<Project> {
    return apiClient(`/projects/${id}`);
  },

  /**
   * Atualiza o passo atual e dados associados do projeto.
   */
  async updateStep(id: string, step: number, data: Record<string, unknown>): Promise<SolarPlant> {
    const project: Project = await apiClient(`/projects/${id}/step`, {
      method: 'PATCH',
      body: JSON.stringify({ step, data })
    });
    return mapProjectToSolarPlant(project);
  },

  /**
   * Envia a foto aérea de referência da usina (Visão Geral, Diagnóstico
   * Técnico) — o back extrai a pose da câmera do XMP da DJI e retorna o
   * projeto já atualizado com `overviewPhoto` preenchido.
   */
  async uploadOverviewPhoto(id: string, file: File): Promise<Project> {
    const formData = new FormData();
    formData.append('photo', file);
    return apiClient(`/projects/${id}/overview-photo`, {
      method: 'POST',
      body: formData,
    });
  },

  /**
   * Envia o PDF de layout (planta de distribuição de strings) e tenta
   * extrair automaticamente os dados da UFV via IA — ver
   * docs/layout_extraction.md no back. Sempre sobe o arquivo com sucesso;
   * `extracted` vem `null` (com `extractionError` explicando o motivo) se
   * a extração automática não estiver configurada ou falhar — o operador
   * preenche os campos manualmente nesse caso.
   */
  async extractLayout(id: string, file: File): Promise<LayoutExtractionResult> {
    const formData = new FormData();
    formData.append('layout', file);
    return apiClient(`/projects/${id}/layout-extraction`, {
      method: 'POST',
      body: formData,
    });
  }
};
