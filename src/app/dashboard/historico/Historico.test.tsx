import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import HistoricoPage from '@/app/dashboard/historico/page';
import { inspectionService } from '@/services/inspectionService';
import { anomalyService } from '@/services/anomalyService';
import { buildInspection } from '@/tests/fixtures';

jest.mock('@/components/layout/DashboardLayout', () => function MockDashboardLayout({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
});

jest.mock('@/contexts/BrandContext', () => ({
  useBrand: () => ({ brand: { primaryColor: '#4f46e5', companyName: 'Solar Vision' } }),
}));

// Contratos da API (Regra 1): inspeções e anomalias vêm dos serviços, mockados aqui
jest.mock('@/services/inspectionService', () => ({
  inspectionService: { listInspections: jest.fn() },
}));
jest.mock('@/services/anomalyService', () => ({
  anomalyService: { getAnomaliesByProject: jest.fn() },
}));

const mockedListInspections = inspectionService.listInspections as jest.Mock;
const mockedGetAnomaliesByProject = anomalyService.getAnomaliesByProject as jest.Mock;

const alpha = buildInspection({ id: 'i-alpha', projectId: 'p1', unitName: 'UFV Alpha', status: 'Concluída' });
const beta = buildInspection({ id: 'i-beta', projectId: 'p2', unitId: 'p2', unitName: 'UFV Beta', status: 'Em Processamento' });

describe('Página de Histórico da Timeline (Ciclo 13)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedListInspections.mockResolvedValue([alpha, beta]);
    mockedGetAnomaliesByProject.mockResolvedValue([]);
  });

  it('deve renderizar a tela de histórico com a lista de unidades vinda do back-end', async () => {
    render(<HistoricoPage />);

    // O título deve estar presente
    expect(screen.getByText(/Histórico de Inspeções/i)).toBeInTheDocument();

    // As inspeções devolvidas pelo serviço aparecem na timeline
    expect(await screen.findByText('UFV Alpha')).toBeInTheDocument();
    expect(screen.getByText('UFV Beta')).toBeInTheDocument();
  });

  it('deve filtrar unidades usando o campo de busca textual', async () => {
    render(<HistoricoPage />);
    await screen.findByText('UFV Alpha');

    // Encontra o input de busca (Search bar)
    const searchInput = screen.getByPlaceholderText(/Buscar por unidade/i);

    // Simula digitando o alvo 'Beta' no input
    fireEvent.change(searchInput, { target: { value: 'Beta' } });

    // A usina Beta continua na tela
    expect(screen.getByText('UFV Beta')).toBeInTheDocument();

    // A usina Alpha deve sumir da lista pois não bate com a busca
    expect(screen.queryByText('UFV Alpha')).not.toBeInTheDocument();
  });

  it('deve filtrar por status no seletor', async () => {
    render(<HistoricoPage />);
    await screen.findByText('UFV Alpha');

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Concluída' } });

    expect(screen.getByText('UFV Alpha')).toBeInTheDocument();
    expect(screen.queryByText('UFV Beta')).not.toBeInTheDocument();
  });

  it('deve exibir o estado vazio quando nenhuma inspeção bate com a busca e permitir limpar os filtros', async () => {
    render(<HistoricoPage />);
    await screen.findByText('UFV Alpha');

    fireEvent.change(screen.getByPlaceholderText(/Buscar por unidade/i), { target: { value: 'inexistente' } });
    expect(screen.getByText(/Sem resultados/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /limpar filtros/i }));

    expect(screen.getByText('UFV Alpha')).toBeInTheDocument();
    expect(screen.getByText('UFV Beta')).toBeInTheDocument();
  });

  it('deve manter a tela funcional (estado vazio) se o back-end falhar ao listar as inspeções', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockedListInspections.mockRejectedValue(new Error('Falha de rede'));

    render(<HistoricoPage />);

    expect(await screen.findByText(/Sem resultados/i)).toBeInTheDocument();
    expect(screen.getByText(/Histórico de Inspeções/i)).toBeInTheDocument();
  });
});
