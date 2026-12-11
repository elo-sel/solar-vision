import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import PlantMosaicView from './PlantMosaicView';
import { Anomaly } from '@/types/anomalies';
import { projectService } from '@/services/projectService';

// Aguarda o carregamento assíncrono do projeto (useEffect -> getRawProject)
// terminar antes de seguir com as asserções, evitando o aviso de "state
// update not wrapped in act" nos testes que não dependem desse dado.
const flushProjectLoad = () => act(() => Promise.resolve());

jest.mock('@/services/projectService', () => ({
  projectService: { getRawProject: jest.fn(), uploadOverviewPhoto: jest.fn() },
}));
const mockedGetRawProject = projectService.getRawProject as jest.Mock;

jest.mock('@/hooks/useUI', () => ({
  useUI: () => ({ viewMode: 'operator' }),
}));

const PROJECT_ID = 'proj-1';

const baseAnomaly: Anomaly = {
  id: 'a1',
  type: 'Ponto Quente',
  deltaT: 25,
  severity: 'Médio',
  status: 'Pendente',
  irUrl: '/img-1.jpg',
  rgbUrl: '/img-1-rgb.jpg',
  boundingBox: { x: 0.1, y: 0.1, width: 0.1, height: 0.1 },
  createdAt: '2024-01-01',
  updatedAt: '2024-01-01',
};

describe('PlantMosaicView', () => {
  beforeEach(() => {
    // Sem foto de referência por padrão — testa os fallbacks (GPS-scatter/grid).
    mockedGetRawProject.mockResolvedValue({ id: PROJECT_ID });
  });

  it('mostra estado vazio quando não há imagens', async () => {
    render(<PlantMosaicView projectId={PROJECT_ID} anomalies={[]} />);
    await flushProjectLoad();
    expect(screen.getByText(/nenhuma imagem térmica disponível/i)).toBeInTheDocument();
  });

  it('agrupa múltiplas anomalias da mesma imagem em uma única peça do mosaico', async () => {
    const anomalies: Anomaly[] = [
      { ...baseAnomaly, id: 'a1', irUrl: '/img-1.jpg' },
      { ...baseAnomaly, id: 'a2', irUrl: '/img-1.jpg' },
      { ...baseAnomaly, id: 'a3', irUrl: '/img-2.jpg' },
    ];
    render(<PlantMosaicView projectId={PROJECT_ID} anomalies={anomalies} />);
    await flushProjectLoad();

    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(2);
  });

  it('cai para o grid (sem GPS) quando nem toda imagem tem coordenadas', async () => {
    const anomalies: Anomaly[] = [
      { ...baseAnomaly, id: 'a1', irUrl: '/img-1.jpg', coordinates: { lat: -23.5, lng: -46.6 } },
      { ...baseAnomaly, id: 'a2', irUrl: '/img-2.jpg' }, // sem GPS
    ];
    render(<PlantMosaicView projectId={PROJECT_ID} anomalies={anomalies} />);
    await flushProjectLoad();

    expect(screen.getByText(/mosaico \(sem gps disponível\)/i)).toBeInTheDocument();
  });

  it('usa posicionamento geográfico quando todas as imagens têm GPS', async () => {
    const anomalies: Anomaly[] = [
      { ...baseAnomaly, id: 'a1', irUrl: '/img-1.jpg', coordinates: { lat: -23.5, lng: -46.6 } },
      { ...baseAnomaly, id: 'a2', irUrl: '/img-2.jpg', coordinates: { lat: -23.6, lng: -46.7 } },
    ];
    render(<PlantMosaicView projectId={PROJECT_ID} anomalies={anomalies} />);
    await flushProjectLoad();

    expect(screen.getByText(/posicionamento por gps/i)).toBeInTheDocument();
  });

  it('chama onSelectAnomaly com a primeira anomalia da imagem ao clicar em uma peça', async () => {
    const onSelectAnomaly = jest.fn();
    const anomalies: Anomaly[] = [{ ...baseAnomaly, id: 'a1', irUrl: '/img-1.jpg' }];
    render(<PlantMosaicView projectId={PROJECT_ID} anomalies={anomalies} onSelectAnomaly={onSelectAnomaly} />);
    await flushProjectLoad();

    fireEvent.click(screen.getByAltText(/imagem térmica 1/i).closest('button')!);
    expect(onSelectAnomaly).toHaveBeenCalledWith(anomalies[0]);
  });

  it('desenha um marcador de bounding box por anomalia', async () => {
    const anomalies: Anomaly[] = [
      { ...baseAnomaly, id: 'a1', irUrl: '/img-1.jpg' },
      { ...baseAnomaly, id: 'a2', irUrl: '/img-1.jpg' },
    ];
    render(<PlantMosaicView projectId={PROJECT_ID} anomalies={anomalies} />);
    await flushProjectLoad();
    expect(screen.getAllByTestId('bounding-box')).toHaveLength(2);
  });

  it('corrige a proporção geográfica (graus de longitude != graus de latitude) em vez de esticar num quadrado', async () => {
    // Coordenadas reais de uma usina: ~219m no eixo N-S contra ~63m no
    // eixo L-O (voo em zigue-zague) — sem correção de metros/grau, isso
    // virava um quadrado distorcido e as miniaturas ficavam amontoadas
    // numa diagonal (bug relatado pelo usuário).
    const anomalies: Anomaly[] = [
      { ...baseAnomaly, id: 'a1', irUrl: '/img-1.jpg', coordinates: { lat: -20.369044, lng: -45.653177 } },
      { ...baseAnomaly, id: 'a2', irUrl: '/img-2.jpg', coordinates: { lat: -20.367076, lng: -45.653447 } },
      { ...baseAnomaly, id: 'a3', irUrl: '/img-3.jpg', coordinates: { lat: -20.368004, lng: -45.653668 } },
    ];
    const { container } = render(<PlantMosaicView projectId={PROJECT_ID} anomalies={anomalies} />);
    await flushProjectLoad();

    const geoContainer = container.querySelector('[style*="aspect-ratio"]') as HTMLElement;
    expect(geoContainer).toBeInTheDocument();
    const aspectRatio = parseFloat(geoContainer.style.aspectRatio);
    // Terreno bem mais alto que largo — a proporção precisa refletir isso (bem abaixo de 1).
    expect(aspectRatio).toBeLessThan(0.5);
    expect(aspectRatio).toBeGreaterThanOrEqual(0.25); // dentro do clamp
  });

  it('limita (clamp) a proporção geográfica em casos extremos (voo em linha única)', async () => {
    // Mesma latitude para todas as imagens — sem o clamp, a divisão por uma
    // altura ~0 faria a proporção explodir e quebrar o layout.
    const anomalies: Anomaly[] = [
      { ...baseAnomaly, id: 'a1', irUrl: '/img-1.jpg', coordinates: { lat: -20.3, lng: -45.65 } },
      { ...baseAnomaly, id: 'a2', irUrl: '/img-2.jpg', coordinates: { lat: -20.3, lng: -45.6 } },
    ];
    const { container } = render(<PlantMosaicView projectId={PROJECT_ID} anomalies={anomalies} />);
    await flushProjectLoad();

    const geoContainer = container.querySelector('[style*="aspect-ratio"]') as HTMLElement;
    const aspectRatio = parseFloat(geoContainer.style.aspectRatio);
    expect(aspectRatio).toBeLessThanOrEqual(4);
  });

  it('usa a foto de referência real (com anomalias projetadas) quando o projeto já tem uma', async () => {
    const overviewPhoto = {
      url: 'https://cloudinary.com/overview.jpg',
      pose: {
        lat: -20.3670829, lng: -45.6534635, relativeAltitude: 58,
        gimbalYaw: -135.6, gimbalPitch: -26.1, gimbalRoll: 0,
        focalLength35mm: 24, imageWidth: 4056, imageHeight: 3040,
      },
    };
    mockedGetRawProject.mockResolvedValue({ id: PROJECT_ID, overviewPhoto });

    const anomalies: Anomaly[] = [
      { ...baseAnomaly, id: 'a1', irUrl: '/img-1.jpg', coordinates: { lat: -20.367763333333333, lng: -45.653668277777776 } },
    ];
    render(<PlantMosaicView projectId={PROJECT_ID} anomalies={anomalies} />);

    expect(await screen.findByText(/foto de referência real/i)).toBeInTheDocument();
  });

  it('mostra "Substituir Foto" quando já existe uma foto de referência, mesmo sem nenhuma anomalia', async () => {
    // Reproduz o cenário relatado: projeto com foto de referência mas 0
    // anomalias — antes disso, uma vez enviada a foto ficava fixa pra
    // sempre, sem nenhum jeito de trocar pela tela de Diagnóstico.
    const overviewPhoto = {
      url: 'https://cloudinary.com/overview.jpg',
      pose: {
        lat: -20.3670829, lng: -45.6534635, relativeAltitude: 58,
        gimbalYaw: -135.6, gimbalPitch: -26.1, gimbalRoll: 0,
        focalLength35mm: 24, imageWidth: 4056, imageHeight: 3040,
      },
    };
    mockedGetRawProject.mockResolvedValue({ id: PROJECT_ID, overviewPhoto });

    render(<PlantMosaicView projectId={PROJECT_ID} anomalies={[]} />);

    const replaceButton = await screen.findByText(/substituir foto/i);
    fireEvent.click(replaceButton);

    expect(screen.getByText(/enviar foto de referência/i)).toBeInTheDocument();
  });
});
