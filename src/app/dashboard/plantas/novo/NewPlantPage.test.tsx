import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import NewPlantPage from './page';
import { UIProvider } from '@/hooks/useUI';
import { projectService } from '@/services/projectService';
import { buildPlant } from '@/tests/fixtures';

// Mock UI Context and Navigation
jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/plantas/novo',
}));

jest.mock('@/contexts/BrandContext', () => ({
  useBrand: () => ({
    brand: { primaryColor: '#000', companyName: 'Solar Vision' }
  })
}));

// Contratos da API (Regra 1): o wizard persiste e lê projetos via serviço, mockado aqui
jest.mock('@/services/projectService', () => ({
  projectService: {
    listProjects: jest.fn(),
    createProject: jest.fn(),
    updateStep: jest.fn(),
    getRawProject: jest.fn(),
    extractLayout: jest.fn(),
  },
}));

const mocked = {
  listProjects: projectService.listProjects as jest.Mock,
  createProject: projectService.createProject as jest.Mock,
  updateStep: projectService.updateStep as jest.Mock,
  getRawProject: projectService.getRawProject as jest.Mock,
  extractLayout: projectService.extractLayout as jest.Mock,
};

const renderPage = () => render(
  <UIProvider>
    <NewPlantPage />
  </UIProvider>
);

const layoutPdf = (name: string): File => new File(['%PDF-1.4'], name, { type: 'application/pdf' });

// Resultado da extração automática (back-end) de um PDF de layout
const extraction = (name: string) => ({
  layoutFileCloudinaryUrl: `https://cloudinary.com/${name}.pdf`,
  extracted: { name, capacity: '5', moduleCount: '9000', stringCount: '300', inverterModel: 'Sungrow 250k' },
});

/**
 * Cria um projeto "Complexo" na Etapa 1 e avança para a Etapa 2 (Projeto), aguardando o
 * back-end criar o projeto (o upload de layout só habilita com o projectId).
 */
const advanceToLayoutStep = async (): Promise<{ container: HTMLElement; uploadBtn: HTMLElement }> => {
  const { container } = renderPage();

  fireEvent.click(screen.getByRole('button', { name: /Novo Projeto/i }));
  fireEvent.click(screen.getByLabelText(/Complexo Solar/i));
  fireEvent.change(screen.getByPlaceholderText(/Ex: Complexo Sol do Sertão/i), { target: { value: 'Complexo Secundário' } });
  fireEvent.click(screen.getByRole('button', { name: /Avançar/i }));

  const uploadBtn = await screen.findByRole('button', { name: /Enviar PDF de Layout/i });
  await waitFor(() => expect(uploadBtn).toBeEnabled());
  return { container, uploadBtn };
};

const selectPdf = (container: HTMLElement, name: string): void => {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [layoutPdf(name)] } });
};

describe('NewPlantPage - TDD Contracts for Lifecycle & Client Restricted View', () => {

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mocked.listProjects.mockResolvedValue([]);
    mocked.createProject.mockResolvedValue(buildPlant({ id: 'proj-1', name: 'Complexo Secundário', type: 'COMPLEXO' }));
    mocked.updateStep.mockResolvedValue(buildPlant({ id: 'proj-1' }));
  });

  test('Deve ser capaz de renderizar a lista de projetos, não só um formulário efêmero', async () => {
    mocked.listProjects.mockResolvedValue([buildPlant({ id: 'p1', name: 'UFV Alpha' })]);

    renderPage();

    // Deve haver um botão visual ou seção que represente a lista de projetos ativos do usuário
    expect(screen.getByText(/Projetos Ativos/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Novo Projeto/i })).toBeInTheDocument();
    // E os projetos vêm do back-end
    expect(await screen.findByText('UFV Alpha')).toBeInTheDocument();
  });

  test('Deve derivar os formulários de UFV a partir da quantidade de layouts enviados na Etapa 2 (Projeto)', async () => {
    mocked.extractLayout
      .mockResolvedValueOnce(extraction('UFV Norte'))
      .mockResolvedValueOnce(extraction('UFV Sul'));

    const { container } = await advanceToLayoutStep();

    // Na Etapa 1 (Registro) ficam só o nome e o radio. O projeto foi criado no back-end ao avançar.
    expect(mocked.createProject).toHaveBeenCalledWith({ name: 'Complexo Secundário', assetType: 'COMPLEXO' });

    // Primeiro Layout Enviado
    selectPdf(container, 'layout-norte.pdf');
    await waitFor(() => expect(screen.getAllByLabelText(/Nome da UFV/i)).toHaveLength(1));

    // Segundo Layout Enviado
    selectPdf(container, 'layout-sul.pdf');
    await waitFor(() => expect(screen.getAllByLabelText(/Nome da UFV/i)).toHaveLength(2));

    // Cada layout gera o conjunto de campos da UFV
    expect(screen.getAllByLabelText(/Potência \(MWp\)/i)).toHaveLength(2);
    expect(screen.getAllByLabelText(/QTD. MÓDULOS/i)).toHaveLength(2);
    expect(screen.getAllByLabelText(/Nº STRINGS/i)).toHaveLength(2);
    expect(screen.getAllByLabelText(/INVERSOR/i)).toHaveLength(2);

    // Os PDFs foram enviados ao projeto recém-criado
    expect(mocked.extractLayout).toHaveBeenCalledTimes(2);
    expect(mocked.extractLayout).toHaveBeenCalledWith('proj-1', expect.any(File));

    // Dados extraídos preenchem os campos e liberam o avanço
    expect(screen.getByDisplayValue('UFV Norte')).toBeInTheDocument();
    expect(screen.getByDisplayValue('UFV Sul')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Avançar/i })).toBeEnabled();
  });

  test('Quando a extração automática não traz dados, o operador preenche e só então pode avançar', async () => {
    mocked.extractLayout.mockResolvedValue({ layoutFileCloudinaryUrl: 'https://cloudinary.com/x.pdf' });

    const { container } = await advanceToLayoutStep();
    selectPdf(container, 'layout.pdf');

    await waitFor(() => expect(screen.getAllByLabelText(/Nome da UFV/i)).toHaveLength(1));
    // Campos técnicos em branco: não dá para avançar
    expect(screen.getByRole('button', { name: /Avançar/i })).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Potência \(MWp\)/i), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText(/QTD. MÓDULOS/i), { target: { value: '9000' } });
    fireEvent.change(screen.getByLabelText(/Nº STRINGS/i), { target: { value: '300' } });
    fireEvent.change(screen.getByLabelText(/INVERSOR/i), { target: { value: 'Sungrow 250k' } });

    expect(screen.getByRole('button', { name: /Avançar/i })).toBeEnabled();
  });

  test('Se o envio do PDF de layout falhar, mostra o erro e não cria formulário de UFV', async () => {
    mocked.extractLayout.mockRejectedValue(new Error('Falha de rede'));

    const { container } = await advanceToLayoutStep();
    selectPdf(container, 'layout.pdf');

    expect(await screen.findByText(/falha de rede/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Nome da UFV/i)).not.toBeInTheDocument();
  });

  describe('Regra de Isolamento (CLIENT): o cliente só interage com o Upload de PDF (Etapa de Projeto)', () => {
    const projetoNaEtapa = (currentStep: number): void => {
      mocked.listProjects.mockResolvedValue([buildPlant({ id: 'p1', name: 'UFV Alpha' })]);
      mocked.getRawProject.mockResolvedValue({ id: 'p1', name: 'UFV Alpha', assetType: 'UFV', currentStep });
    };

    const abrirProjeto = async (): Promise<void> => {
      renderPage();
      fireEvent.click(await screen.findByText('UFV Alpha'));
    };

    test('bloqueia com "Acesso Restrito" as etapas administrativas e esconde a navegação', async () => {
      localStorage.setItem('solarvision-viewmode', 'client');
      projetoNaEtapa(0);

      await abrirProjeto();

      expect(await screen.findByText(/Acesso Restrito/i)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Avançar/i })).not.toBeInTheDocument();
      expect(screen.queryByPlaceholderText(/Ex: Complexo Sol do Sertão/i)).not.toBeInTheDocument();
    });

    test('libera apenas a etapa de Projeto (upload de layout)', async () => {
      localStorage.setItem('solarvision-viewmode', 'client');
      projetoNaEtapa(1);

      await abrirProjeto();

      expect(await screen.findByText(/Upload do PDF de Layout/i)).toBeInTheDocument();
      expect(screen.queryByText(/Acesso Restrito/i)).not.toBeInTheDocument();
    });

    test('o operador enxerga o formulário normal da mesma etapa que o cliente não vê', async () => {
      projetoNaEtapa(0);

      await abrirProjeto();

      expect(await screen.findByPlaceholderText(/Ex: Complexo Sol do Sertão/i)).toBeInTheDocument();
      expect(screen.queryByText(/Acesso Restrito/i)).not.toBeInTheDocument();
    });
  });

});
