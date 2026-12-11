import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import HistoricoPage from './page';
import { inspectionService } from '@/services/inspectionService';
import { anomalyService } from '@/services/anomalyService';
import { buildAnomaly, buildInspection } from '@/tests/fixtures';

jest.mock('@/contexts/BrandContext', () => ({
  useBrand: () => ({
    brand: { primaryColor: '#000', companyName: 'Solar Vision' }
  })
}));

// Mock do DashboardLayout nativo
jest.mock('@/components/layout/DashboardLayout', () => {
  return function MockDashboardLayout({ children }: { children: React.ReactNode }) {
    return <div data-testid="dashboard-layout">{children}</div>;
  };
});

// Contratos da API (Regra 1): inspeções e anomalias vêm dos serviços, mockados aqui
jest.mock('@/services/inspectionService', () => ({
  inspectionService: { listInspections: jest.fn() },
}));
jest.mock('@/services/anomalyService', () => ({
  anomalyService: { getAnomaliesByProject: jest.fn() },
}));

const mockedListInspections = inspectionService.listInspections as jest.Mock;
const mockedGetAnomaliesByProject = anomalyService.getAnomaliesByProject as jest.Mock;

/**
 * O back-end nunca marca uma inspeção como "Concluída" sozinho: a tela deriva o estado
 * a partir das anomalias já detectadas (pendentes de validação ou todas validadas).
 */
describe('HistoricoPage Component - AI Analysis Worflow', () => {
  const emProcessamento = buildInspection({ id: 'insp-1', projectId: 'p1', unitName: 'UFV Alpha', status: 'Em Processamento' });

  beforeEach(() => {
    jest.clearAllMocks();
    mockedListInspections.mockResolvedValue([emProcessamento]);
  });

  test('Mantém "Processando Base" enquanto a IA ainda não gerou anomalias', async () => {
    mockedGetAnomaliesByProject.mockResolvedValue([]);

    render(<HistoricoPage />);

    expect(await screen.findByText(/Processando Base/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Em Processamento/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole('link', { name: /Iniciar Análise/i })).not.toBeInTheDocument();
  });

  test('Exibe "Aguardando Análise Técnica" e o link "Iniciar Análise" quando há anomalias pendentes', async () => {
    mockedGetAnomaliesByProject.mockResolvedValue([
      buildAnomaly({ id: 'a1', inspectionId: 'insp-1', status: 'Pendente' }),
      buildAnomaly({ id: 'a2', inspectionId: 'insp-1', status: 'Resolvido' }),
    ]);

    render(<HistoricoPage />);

    const link = await screen.findByRole('link', { name: /Iniciar Análise/i });
    expect(link).toHaveAttribute('href', '/dashboard/diagnostico?plantId=p1');
    expect(screen.getByText(/Aguardando Análise Técnica/i)).toBeInTheDocument();
    expect(screen.getByText(/2 anomalia\(s\) detectada\(s\)/i)).toBeInTheDocument();
  });

  test('Considera a inspeção "Concluída" quando todas as anomalias foram validadas e oferece o Resumo', async () => {
    mockedGetAnomaliesByProject.mockResolvedValue([
      buildAnomaly({ id: 'a1', inspectionId: 'insp-1', status: 'Resolvido', severity: 'Crítico' }),
      buildAnomaly({ id: 'a2', inspectionId: 'insp-1', status: 'Falso Positivo' }),
    ]);

    render(<HistoricoPage />);

    const resumo = await screen.findByRole('link', { name: /Resumo/i });
    expect(resumo).toHaveAttribute('href', '/dashboard/historico/insp-1');
    expect(screen.getByText('Concluída')).toBeInTheDocument();
    expect(screen.getByText(/1 Falhas Críticas/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Iniciar Análise/i })).not.toBeInTheDocument();
  });

  test('Só conta as anomalias da própria inspeção (não mistura inspeções do mesmo projeto)', async () => {
    mockedGetAnomaliesByProject.mockResolvedValue([
      buildAnomaly({ id: 'a1', inspectionId: 'outra-inspecao', status: 'Pendente' }),
    ]);

    render(<HistoricoPage />);

    expect(await screen.findByText(/Processando Base/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Iniciar Análise/i })).not.toBeInTheDocument();
  });

  test('Inspeção "Concluída" sem anomalias críticas mostra "Zero Risco"', async () => {
    mockedListInspections.mockResolvedValue([{ ...emProcessamento, status: 'Concluída' }]);
    mockedGetAnomaliesByProject.mockResolvedValue([]);

    render(<HistoricoPage />);

    expect(await screen.findByText(/Nenhuma Falha Crítica, Zero Risco/i)).toBeInTheDocument();
  });
});
