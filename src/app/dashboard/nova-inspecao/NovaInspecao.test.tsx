import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import NovaInspecaoPage from '@/app/dashboard/nova-inspecao/page';
import { projectService } from '@/services/projectService';
import { inspectionService } from '@/services/inspectionService';
import { buildPlant } from '@/tests/fixtures';

// A página usa o router só para o passo final; o DashboardLayout (Sidebar/Header) é isolado.
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/components/layout/DashboardLayout', () => function MockDashboardLayout({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
});

jest.mock('@/contexts/BrandContext', () => ({
  useBrand: () => ({ brand: { primaryColor: '#4f46e5' } }),
}));

// A página lê as usinas e registra a inspeção no back-end (Regra 1: contratos mockados)
jest.mock('@/services/projectService', () => ({
  projectService: { listProjects: jest.fn() },
}));
jest.mock('@/services/inspectionService', () => ({
  inspectionService: { createInspection: jest.fn() },
}));

const mockedListProjects = projectService.listProjects as jest.Mock;
const mockedCreateInspection = inspectionService.createInspection as jest.Mock;

// Espera as usinas carregarem e preenche os 3 campos obrigatórios sem valor padrão
const fillRequiredFields = async (): Promise<void> => {
  await screen.findByRole('option', { name: /UFV Alpha/i });
  fireEvent.change(screen.getByLabelText(/seleção de ativo/i), { target: { value: 'p1' } });
  fireEvent.change(screen.getByLabelText(/data da inspeção/i), { target: { value: '2026-04-20' } });
  fireEvent.change(screen.getByLabelText(/responsável técnico/i), { target: { value: 'João Piloto' } });
};

describe('Página de Nova Inspeção (Registro da inspeção)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockedListProjects.mockResolvedValue([buildPlant()]);
    mockedCreateInspection.mockResolvedValue({ id: 'insp-novo' });
  });

  it('deve renderizar o formulário inicial corretamente', async () => {
    render(<NovaInspecaoPage />);

    expect(screen.getByLabelText(/seleção de ativo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/data da inspeção/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Responsável Técnico/i)).toBeInTheDocument();
    // aguarda o carregamento das usinas para evitar atualização de estado fora do act
    await screen.findByRole('option', { name: /UFV Alpha/i });
  });

  it('deve listar as usinas vindas do back-end no seletor de ativo', async () => {
    render(<NovaInspecaoPage />);

    expect(await screen.findByRole('option', { name: /UFV Alpha \(UFV\)/i })).toBeInTheDocument();
    expect(mockedListProjects).toHaveBeenCalledTimes(1);
  });

  it('não deve permitir registrar com os campos obrigatórios vazios', async () => {
    render(<NovaInspecaoPage />);
    await screen.findByRole('option', { name: /UFV Alpha/i });

    expect(screen.getByRole('button', { name: /Registrar Inspeção/i })).toBeDisabled();
  });

  it('deve habilitar o registro após preencher usina, data e responsável', async () => {
    render(<NovaInspecaoPage />);

    await fillRequiredFields();

    expect(screen.getByRole('button', { name: /Registrar Inspeção/i })).toBeEnabled();
  });

  it('deve enviar a inspeção ao back-end como "Aguardando Upload" e passar para o processamento', async () => {
    render(<NovaInspecaoPage />);
    await fillRequiredFields();

    fireEvent.click(screen.getByRole('button', { name: /Registrar Inspeção/i }));

    await waitFor(() => expect(mockedCreateInspection).toHaveBeenCalledTimes(1));
    expect(mockedCreateInspection).toHaveBeenCalledWith(expect.objectContaining({
      unitId: 'p1',
      unitName: 'UFV Alpha',
      inspector: 'João Piloto',
      date: '2026-04-20',
      status: 'Aguardando Upload',
    }));
    expect(await screen.findByText(/Processando Dados/i)).toBeInTheDocument();
  });

  it('deve permanecer no formulário se o back-end recusar o registro', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockedCreateInspection.mockRejectedValue(new Error('Falha de rede'));
    render(<NovaInspecaoPage />);
    await fillRequiredFields();

    fireEvent.click(screen.getByRole('button', { name: /Registrar Inspeção/i }));

    await waitFor(() => expect(mockedCreateInspection).toHaveBeenCalled());
    expect(screen.queryByText(/Processando Dados/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/responsável técnico/i)).toBeInTheDocument();
  });
});
