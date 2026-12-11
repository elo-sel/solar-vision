import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import NovaInspecaoPage from '../../nova-inspecao/page';
import UploadPage from '../../upload/page';
import HistoricoPage from '../../historico/page';
import { projectService } from '@/services/projectService';
import { inspectionService } from '@/services/inspectionService';
import { anomalyService } from '@/services/anomalyService';
import { enqueue } from '@/services/uploadQueueStore';
import { buildInspection, buildPlant } from '@/tests/fixtures';

// Mock do DashboardLayout e Hooks
jest.mock('@/components/layout/DashboardLayout', () => function MockDashboardLayout({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
});
jest.mock('@/contexts/BrandContext', () => ({
  useBrand: () => ({
    brand: {
      primaryColor: '#4f46e5',
      logoUrl: '/logo.png'
    }
  })
}));
jest.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: jest.fn() }),
  useRouter: () => ({ push: jest.fn() })
}));

// Contratos da API (Regra 1): as telas conversam com os serviços, que são mockados aqui
jest.mock('@/services/projectService', () => ({
  projectService: { listProjects: jest.fn() },
}));
jest.mock('@/services/inspectionService', () => ({
  inspectionService: { listInspections: jest.fn(), createInspection: jest.fn() },
}));
jest.mock('@/services/anomalyService', () => ({
  anomalyService: { getAnomaliesByProject: jest.fn() },
}));
jest.mock('@/services/uploadQueueStore', () => ({ enqueue: jest.fn() }));

// Painéis com estado próprio (fila e foto geral) têm testes separados
jest.mock('@/components/upload/UploadQueuePanel', () => function MockUploadQueuePanel() { return null; });
jest.mock('@/components/upload/OverviewPhotoPriorityCard', () => function MockOverviewPhotoPriorityCard() { return null; });

const mockedListProjects = projectService.listProjects as jest.Mock;
const mockedListInspections = inspectionService.listInspections as jest.Mock;
const mockedCreateInspection = inspectionService.createInspection as jest.Mock;
const mockedGetAnomaliesByProject = anomalyService.getAnomaliesByProject as jest.Mock;
const mockedEnqueue = enqueue as jest.Mock;

const makeFile = (name: string, content: string): File => new File([content], name, { type: 'image/jpeg' });

describe('Fluxo Operacional de Inspeção (TDD)', () => {

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockedListProjects.mockResolvedValue([buildPlant()]);
    mockedListInspections.mockResolvedValue([]);
    mockedCreateInspection.mockResolvedValue({ id: 'insp-novo' });
    mockedGetAnomaliesByProject.mockResolvedValue([]);
  });

  it('deve registrar uma nova inspeção no back-end como "Aguardando Upload"', async () => {
    render(<NovaInspecaoPage />);

    // Simula preenchimento do formulário (a inspeção é registrada só com os dados técnicos, sem arquivos)
    await screen.findByRole('option', { name: /UFV Alpha/i });
    fireEvent.change(screen.getByLabelText(/seleção de ativo/i), { target: { value: 'p1' } });
    fireEvent.change(screen.getByLabelText(/data da inspeção/i), { target: { value: '2026-04-20' } });
    fireEvent.change(screen.getByPlaceholderText(/nome do piloto/i), { target: { value: 'João Piloto' } });

    fireEvent.click(screen.getByRole('button', { name: /registrar inspeção/i }));

    await waitFor(() => expect(mockedCreateInspection).toHaveBeenCalledTimes(1));
    expect(mockedCreateInspection.mock.calls[0][0].status).toBe('Aguardando Upload');
  });

  describe('página de Upload', () => {
    const pendente = buildInspection({ id: 'insp-123', unitName: 'UFV Teste', status: 'Aguardando Upload' });
    const concluida = buildInspection({ id: 'insp-ok', unitName: 'UFV Pronta', status: 'Concluída' });

    // Seleciona a inspeção e anexa os arquivos nos dois canais (inputs: 1º = IR, 2º = RGB)
    const preparar = async (thermal: File[], visual: File[]): Promise<void> => {
      const { container } = render(<UploadPage />);
      await screen.findByRole('option', { name: /UFV Teste/i });
      fireEvent.change(screen.getByLabelText(/selecionar inspeção/i), { target: { value: 'insp-123' } });

      const [thermalInput, visualInput] = Array.from(container.querySelectorAll('input[type="file"]'));
      fireEvent.change(thermalInput, { target: { files: thermal } });
      fireEvent.change(visualInput, { target: { files: visual } });
    };

    beforeEach(() => {
      mockedListInspections.mockResolvedValue([pendente, concluida]);
    });

    it('deve listar apenas inspeções aguardando upload', async () => {
      render(<UploadPage />);

      expect(await screen.findByRole('option', { name: /UFV Teste/i })).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: /UFV Pronta/i })).not.toBeInTheDocument();
    });

    it('deve enfileirar os pares IR+RGB da inspeção selecionada, pareados por ordem alfabética do nome', async () => {
      await preparar(
        [makeFile('B_T.jpg', 'b-ir'), makeFile('A_T.jpg', 'a-ir')],
        [makeFile('B_V.jpg', 'b-rgb'), makeFile('A_V.jpg', 'a-rgb')]
      );

      fireEvent.click(screen.getByRole('button', { name: /adicionar 2 par\(es\) à fila/i }));

      expect(mockedEnqueue).toHaveBeenCalledTimes(1);
      const [inspectionId, label, projectId, pairs] = mockedEnqueue.mock.calls[0];
      expect(inspectionId).toBe('insp-123');
      expect(label).toBe('UFV Teste - 20 de abril de 2026');
      expect(projectId).toBe('p1');
      expect(pairs.map((p: { thermalFile: File; visualFile: File }) => [p.thermalFile.name, p.visualFile.name]))
        .toEqual([['A_T.jpg', 'A_V.jpg'], ['B_T.jpg', 'B_V.jpg']]);
    });

    it('não deve permitir enfileirar quando a quantidade de IR e RGB é diferente', async () => {
      await preparar(
        [makeFile('A_T.jpg', 'a-ir')],
        [makeFile('A_V.jpg', 'a-rgb'), makeFile('B_V.jpg', 'b-rgb')]
      );

      expect(screen.getByRole('button', { name: /à fila/i })).toBeDisabled();
      expect(mockedEnqueue).not.toHaveBeenCalled();
    });

    it('não deve permitir enfileirar sem selecionar uma inspeção', async () => {
      render(<UploadPage />);
      await screen.findByRole('option', { name: /UFV Teste/i });

      expect(screen.getByRole('button', { name: /à fila/i })).toBeDisabled();
    });
  });

  it('deve exibir no Histórico o status vindo do back-end (inspeção ainda em processamento)', async () => {
    mockedListInspections.mockResolvedValue([
      buildInspection({ id: 'H-999', unitName: 'UFV Histórico', status: 'Em Processamento', date: '20 de março de 2026' }),
    ]);

    render(<HistoricoPage />);

    expect(await screen.findByText(/UFV Histórico/i)).toBeInTheDocument();
    const statusBadges = screen.getAllByText(/Em Processamento/i);
    expect(statusBadges.length).toBeGreaterThanOrEqual(1);
  });
});
