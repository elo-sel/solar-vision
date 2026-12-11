import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ReportsPage from '../page';
import { mockTemplates } from '@/services/mocks/templates';
import { reportService, ReportPackage } from '@/services/reportService';
import { apiClient } from '@/services/api';
import { BackendAnomaly } from '@/types/backend';

// Parâmetros de URL (?plantId= / ?id=) controlados por teste
const mockSearchParams = new Map<string, string>();
jest.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: (key: string) => mockSearchParams.get(key) ?? null }),
}));

// Mock do DashboardLayout para evitar erros de contexto de navegação
jest.mock('@/components/layout/DashboardLayout', () => function MockDashboardLayout({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
});

// Mock do react-to-print
jest.mock('react-to-print', () => ({
  useReactToPrint: () => jest.fn(),
}));

// Contratos da API (Regra 1): pacote do relatório e lista de inspeções mockados
jest.mock('@/services/reportService', () => ({
  reportService: { getReportPackage: jest.fn(), markReportGenerated: jest.fn() },
}));
jest.mock('@/services/api', () => ({ apiClient: jest.fn() }));

const mockedGetReportPackage = reportService.getReportPackage as jest.Mock;
const mockedApiClient = apiClient as jest.Mock;

const validatedAnomaly: BackendAnomaly = {
  id: 'an-1',
  code: 'PT-01',
  projectId: 'p1',
  inspectionId: 'insp-1',
  type: 'Módulo Trincado',
  deltaT: 45.2,
  severity: 'Crítico',
  status: 'Resolvido',
  irUrl: '',
  rgbUrl: '',
  boundingBox: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 },
  timestamps: { createdAt: '2026-04-20T00:00:00.000Z', updatedAt: '2026-04-20T00:00:00.000Z' },
};

const reportPackage: ReportPackage = {
  project: { id: 'p1', name: 'UFV Alpha', assetType: 'UFV', currentStep: 7 },
  anomalies: [validatedAnomaly],
  summary: { counts: { critical: 1, medium: 0, low: 0 }, totalAnomalies: 1 },
};

describe('ReportsPage - Integração de Templates e Preview', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams.clear();
    mockedApiClient.mockResolvedValue([]);
    mockedGetReportPackage.mockResolvedValue(reportPackage);
  });

  it('deve renderizar o título da seção de configuração', () => {
    render(<ReportsPage />);
    const elements = screen.queryAllByText(/Configuração do Documento/i);
    expect(elements.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('deve listar todos os templates disponíveis no seletor', () => {
    render(<ReportsPage />);
    mockTemplates.forEach(template => {
      // Como o template name pode aparecer no seletor e no preview (se aberto), usamos getAll
      expect(screen.getAllByText(template.name).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('deve permitir trocar o template selecionado', () => {
    render(<ReportsPage />);
    const select = screen.getByRole('combobox');

    if (mockTemplates.length > 1) {
      fireEvent.change(select, { target: { value: mockTemplates[1].id } });
      expect(select).toHaveValue(mockTemplates[1].id);
    }
  });

  it('deve abrir o modal de pré-visualização ao clicar em Pré-visualizar', () => {
    render(<ReportsPage />);
    const previewBtn = screen.getByText(/Pré-visualizar/i);
    fireEvent.click(previewBtn);
    expect(screen.getByText(/Pré-visualização do Relatório/i)).toBeInTheDocument();
  });

  it('deve manter o contêiner de impressão no DOM mas fora da tela (off-screen) para carregar imagens', () => {
    // Este teste garante que o navegador carregue as imagens preventivamente
    const { container } = render(<ReportsPage />);
    // Buscamos o contêiner que envolve o componente de impressão (EditorCanvas is inside)
    // Procuramos por classes que indiquem posicionamento absoluto negativo
    const offScreenDiv = container.querySelector('.absolute.-left-\\[9999px\\]');
    expect(offScreenDiv).toBeInTheDocument();
  });

  describe('dados do relatório (API)', () => {
    it('deve avisar que nenhuma usina foi selecionada e não consultar o back-end', () => {
      render(<ReportsPage />);

      expect(screen.getByText(/nenhuma usina selecionada/i)).toBeInTheDocument();
      expect(mockedGetReportPackage).not.toHaveBeenCalled();
    });

    it('deve buscar o pacote de relatório da usina informada em ?plantId= e exibir o nome dela', async () => {
      mockSearchParams.set('plantId', 'p1');

      render(<ReportsPage />);

      await waitFor(() => expect(mockedGetReportPackage).toHaveBeenCalledWith('p1'));
      expect(await screen.findByText('UFV Alpha')).toBeInTheDocument();
      expect(screen.queryByText(/nenhuma usina selecionada/i)).not.toBeInTheDocument();
    });

    it('deve exibir as anomalias validadas devolvidas pelo pacote (Regra 10)', async () => {
      mockSearchParams.set('plantId', 'p1');

      render(<ReportsPage />);

      expect((await screen.findAllByText('PT-01')).length).toBeGreaterThanOrEqual(1);
    });

    it('deve exibir mensagem de erro quando o pacote não pode ser carregado', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      mockedGetReportPackage.mockRejectedValue(new Error('Falha de rede'));
      mockSearchParams.set('plantId', 'p1');

      render(<ReportsPage />);

      expect(await screen.findByText(/não foi possível carregar os dados do relatório/i)).toBeInTheDocument();
    });
  });
});
