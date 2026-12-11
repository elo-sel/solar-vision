import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import MosaicOverviewPhoto from './MosaicOverviewPhoto';
import { Anomaly } from '@/types/anomalies';
import { OverviewPhoto } from '@/types/backend';

// Pose real (mesma usada na validação de utils/cameraProjection.ts).
const overviewPhoto: OverviewPhoto = {
  url: 'https://cloudinary.com/overview.jpg',
  pose: {
    lat: -20.3670829, lng: -45.6534635, relativeAltitude: 58,
    gimbalYaw: -135.6, gimbalPitch: -26.1, gimbalRoll: 0,
    focalLength35mm: 24, imageWidth: 4056, imageHeight: 3040,
  },
};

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

describe('MosaicOverviewPhoto', () => {
  it('renderiza um marcador para cada anomalia que cai dentro do enquadramento real da foto', () => {
    const anomalies: Anomaly[] = [
      // PT-51 — validado: projeta dentro do quadro real.
      { ...baseAnomaly, id: 'a1', coordinates: { lat: -20.367763333333333, lng: -45.653668277777776 } },
    ];
    render(<MosaicOverviewPhoto overviewPhoto={overviewPhoto} anomalies={anomalies} />);

    expect(screen.getByTitle(/a1 — ponto quente/i)).toBeInTheDocument();
  });

  it('não mostra marcador, e soma no aviso, para anomalias fora do enquadramento dessa foto', () => {
    const anomalies: Anomaly[] = [
      // PT-08 — validado: projeta fora dos limites da imagem.
      { ...baseAnomaly, id: 'a1', coordinates: { lat: -20.368382666666665, lng: -45.65350275 } },
    ];
    render(<MosaicOverviewPhoto overviewPhoto={overviewPhoto} anomalies={anomalies} />);

    expect(screen.queryByTitle(/a1/i)).not.toBeInTheDocument();
    expect(screen.getByText(/1 anomalia\(s\) fora do enquadramento desta foto/i)).toBeInTheDocument();
  });

  it('conta anomalias sem GPS separadamente, sem tentar projetá-las', () => {
    const anomalies: Anomaly[] = [{ ...baseAnomaly, id: 'a1' }]; // sem coordinates
    render(<MosaicOverviewPhoto overviewPhoto={overviewPhoto} anomalies={anomalies} />);

    expect(screen.getByText(/1 anomalia\(s\) sem gps/i)).toBeInTheDocument();
  });

  it('chama onSelectAnomaly ao clicar num marcador projetado', () => {
    const onSelectAnomaly = jest.fn();
    const anomalies: Anomaly[] = [
      { ...baseAnomaly, id: 'a1', coordinates: { lat: -20.367763333333333, lng: -45.653668277777776 } },
    ];
    render(<MosaicOverviewPhoto overviewPhoto={overviewPhoto} anomalies={anomalies} onSelectAnomaly={onSelectAnomaly} />);

    fireEvent.click(screen.getByTitle(/a1 — ponto quente/i));
    expect(onSelectAnomaly).toHaveBeenCalledWith(anomalies[0]);
  });

  it('não mostra nenhum aviso quando todas as anomalias têm GPS e caem dentro do quadro', () => {
    const anomalies: Anomaly[] = [
      { ...baseAnomaly, id: 'a1', coordinates: { lat: -20.367763333333333, lng: -45.653668277777776 } },
    ];
    render(<MosaicOverviewPhoto overviewPhoto={overviewPhoto} anomalies={anomalies} />);

    expect(screen.queryByText(/fora do enquadramento/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sem gps/i)).not.toBeInTheDocument();
  });
});
