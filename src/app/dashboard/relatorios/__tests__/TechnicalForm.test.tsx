import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import NovaInspecaoPage from '../../nova-inspecao/page';
import { projectService } from '@/services/projectService';
import { inspectionService } from '@/services/inspectionService';
import { buildPlant } from '@/tests/fixtures';

// Mock do DashboardLayout e Hooks
jest.mock('@/components/layout/DashboardLayout', () => function MockDashboardLayout({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
});
jest.mock('@/contexts/BrandContext', () => ({
  useBrand: () => ({ brand: { primaryColor: '#4f46e5' } })
}));
jest.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: jest.fn() }),
  useRouter: () => ({ push: jest.fn() })
}));

// Contratos da API (Regra 1): usinas lidas e inspeção registrada via serviços mockados
jest.mock('@/services/projectService', () => ({
  projectService: { listProjects: jest.fn() },
}));
jest.mock('@/services/inspectionService', () => ({
  inspectionService: { createInspection: jest.fn() },
}));

const mockedListProjects = projectService.listProjects as jest.Mock;
const mockedCreateInspection = inspectionService.createInspection as jest.Mock;

describe('Nova Inspeção - Formulário Técnico (TDD)', () => {

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockedListProjects.mockResolvedValue([buildPlant()]);
    mockedCreateInspection.mockResolvedValue({ id: 'insp-novo' });
  });

  it('deve registrar uma inspeção com os novos campos técnicos sem exigir arquivos', async () => {
    render(<NovaInspecaoPage />);
    await screen.findByRole('option', { name: /UFV Alpha/i });

    // 1. Dados Gerais
    fireEvent.change(screen.getByLabelText(/seleção de ativo/i), { target: { value: 'p1' } });
    fireEvent.change(screen.getByLabelText(/data da inspeção/i), { target: { value: '2026-04-20' } });
    fireEvent.change(screen.getByLabelText(/responsável técnico/i), { target: { value: 'João Piloto' } });

    // 2. Condições Ambientais (Obrigatórios) — o campo "Nuvens (Céu)" é o de cobertura de nuvens
    fireEvent.change(screen.getByLabelText(/temperatura/i), { target: { value: '34' } });
    fireEvent.change(screen.getByLabelText(/vento/i), { target: { value: '2.1' } });
    fireEvent.change(screen.getByLabelText(/nuvens/i), { target: { value: 'Céu Limpo' } });

    // 3. Equipamentos (Possuem defaults, mas testamos a edição)
    fireEvent.change(screen.getByLabelText(/drone/i), { target: { value: 'DJI Matrice 300 RTK' } });
    fireEvent.change(screen.getByLabelText(/câmera/i), { target: { value: 'FLIR Vue Pro R 640' } });

    const submitBtn = screen.getByRole('button', { name: /registrar inspeção/i });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);

    await waitFor(() => expect(mockedCreateInspection).toHaveBeenCalledTimes(1));
    const payload = mockedCreateInspection.mock.calls[0][0];
    expect(payload.technicalData).toMatchObject({
      envTemp: '34',
      envWind: '2.1',
      envClouds: 'Céu Limpo',
      droneModel: 'DJI Matrice 300 RTK',
      cameraModel: 'FLIR Vue Pro R 640',
    });
  });

  it('deve manter o botão desabilitado se campos obrigatórios estiverem vazios', async () => {
    render(<NovaInspecaoPage />);
    await screen.findByRole('option', { name: /UFV Alpha/i });

    const submitBtn = screen.getByRole('button', { name: /registrar inspeção/i });
    // Limpando campo obrigatório (Ex: Responsável)
    fireEvent.change(screen.getByLabelText(/responsável técnico/i), { target: { value: '' } });

    expect(submitBtn).toBeDisabled();
  });

  it('deve manter o botão desabilitado ao esvaziar um campo técnico obrigatório (temperatura)', async () => {
    render(<NovaInspecaoPage />);
    await screen.findByRole('option', { name: /UFV Alpha/i });
    fireEvent.change(screen.getByLabelText(/seleção de ativo/i), { target: { value: 'p1' } });
    fireEvent.change(screen.getByLabelText(/data da inspeção/i), { target: { value: '2026-04-20' } });
    fireEvent.change(screen.getByLabelText(/responsável técnico/i), { target: { value: 'João Piloto' } });
    const submitBtn = screen.getByRole('button', { name: /registrar inspeção/i });
    expect(submitBtn).toBeEnabled();

    fireEvent.change(screen.getByLabelText(/temperatura/i), { target: { value: '' } });

    expect(submitBtn).toBeDisabled();
  });
});
