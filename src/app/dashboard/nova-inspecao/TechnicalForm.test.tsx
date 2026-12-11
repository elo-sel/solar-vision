/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import NovaInspecaoPage from './page';
import { useRouter } from 'next/navigation';
import { projectService } from '@/services/projectService';
import { buildPlant } from '@/tests/fixtures';

// Mock localStorage
const localStorageMock = (function() {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value.toString(); },
    clear: () => { store = {}; },
    removeItem: (key: string) => { delete store[key]; }
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock dependencies
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}));

jest.mock('@/components/layout/DashboardLayout', () => function MockDashboardLayout({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
});

jest.mock('@/contexts/BrandContext', () => ({
  useBrand: () => ({ brand: { primaryColor: '#000', name: 'Test' } })
}));

jest.mock('@/services/projectService', () => ({
  projectService: { listProjects: jest.fn() },
}));
jest.mock('@/services/inspectionService', () => ({
  inspectionService: { createInspection: jest.fn() },
}));

describe('NovaInspecao Technical Form', () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    (projectService.listProjects as jest.Mock).mockResolvedValue([buildPlant()]);
    // Clear localStorage
    window.localStorage.clear();
  });

  // Aguarda as usinas carregarem (evita atualização de estado fora do act)
  const renderPage = async (): Promise<void> => {
    render(<NovaInspecaoPage />);
    await screen.findByRole('option', { name: /UFV Alpha/i });
  };

  it('renders technical form sections instead of dropzone', async () => {
    await renderPage();

    expect(screen.getByText(/Condições Ambientais/i)).toBeInTheDocument();
    expect(screen.getByText(/Equipamentos Utilizados/i)).toBeInTheDocument();
    expect(screen.getByText(/Procedimento de Inspeção/i)).toBeInTheDocument();
  });

  it('validates mandatory fields before allowing registration', async () => {
    await renderPage();

    const submitBtn = screen.getByRole('button', { name: /Registrar Inspeção/i });
    expect(submitBtn).toBeDisabled();

    const tempInput = screen.getByLabelText(/Temperatura/i);
    expect(tempInput).toBeRequired();

    const droneInput = screen.getByLabelText(/Drone/i);
    expect(droneInput).toBeRequired();
  });

  it('handles field changes correctly', async () => {
    await renderPage();

    const tempInput = screen.getByLabelText(/Temperatura/i) as HTMLInputElement;
    fireEvent.change(tempInput, { target: { value: '35' } });
    expect(tempInput.value).toBe('35');

    const droneInput = screen.getByLabelText(/Drone/i) as HTMLInputElement;
    fireEvent.change(droneInput, { target: { value: 'DJI M300' } });
    expect(droneInput.value).toBe('DJI M300');
  });
});
