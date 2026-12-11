import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import AnomalyVisualizer from './AnomalyVisualizer';
import { Anomaly } from '@/types/anomalies';

// Mock das dependências externas
jest.mock('react-zoom-pan-pinch', () => ({
  TransformWrapper: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TransformComponent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useControls: () => ({ zoomIn: jest.fn(), zoomOut: jest.fn(), resetTransform: jest.fn() }),
}));

const mockAnomaly: Anomaly = {
  id: 'PT-01',
  type: 'Ponto Quente',
  deltaT: 25.5,
  severity: 'Médio',
  status: 'Pendente',
  location: { route: 'RT-01', string: 'ST-01', position: 'superior' },
  irUrl: '/assets/demo-thermal.jpg',
  rgbUrl: '/assets/demo-visual.jpg',
  boundingBox: { x: 0.4, y: 0.3, width: 0.2, height: 0.2 },
  createdAt: '2024-01-01',
  updatedAt: '2024-01-01',
};

describe('AnomalyVisualizer Component', () => {
  it('deve renderizar somente a imagem térmica (Regra 5 — AGENTS.md)', () => {
    render(<AnomalyVisualizer anomaly={mockAnomaly} />);

    const images = screen.getAllByRole('img');
    const irImage = images.find(img => img.getAttribute('src') === mockAnomaly.irUrl);
    const rgbImage = images.find(img => img.getAttribute('src') === mockAnomaly.rgbUrl);

    expect(irImage).toBeInTheDocument();
    expect(rgbImage).toBeUndefined();
    expect(images).toHaveLength(1);
  });

  it('deve renderizar a Bounding Box sobre a imagem térmica', () => {
    render(<AnomalyVisualizer anomaly={mockAnomaly} />);

    const bboxes = screen.getAllByTestId('bounding-box');
    expect(bboxes).toHaveLength(1);
  });

  it('deve exibir a identificação do canal térmico', () => {
    render(<AnomalyVisualizer anomaly={mockAnomaly} />);
    expect(screen.getByText(/térmico/i)).toBeInTheDocument();
  });
});
