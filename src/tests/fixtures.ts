import { ProjectStatus, SolarPlant } from '@/types/plants';
import { Inspection } from '@/services/inspectionService';
import { Anomaly } from '@/types/anomalies';

/**
 * Fábricas de dados para os testes de página (que agora conversam com os serviços
 * da API, mockados com jest.mock). Cada campo pode ser sobrescrito por teste.
 */
export const buildPlant = (overrides: Partial<SolarPlant> = {}): SolarPlant => ({
  id: 'p1',
  name: 'UFV Alpha',
  type: 'UFV',
  capacityKWp: 5200,
  location: '',
  status: ProjectStatus.FASE_RELATORIO,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

export const buildInspection = (overrides: Partial<Inspection> = {}): Inspection => ({
  id: 'insp-1',
  projectId: 'p1',
  unitId: 'p1',
  unitName: 'UFV Alpha',
  date: '20 de abril de 2026',
  status: 'Aguardando Upload',
  inspector: 'João Piloto',
  ...overrides,
});

export const buildAnomaly = (overrides: Partial<Anomaly> = {}): Anomaly => ({
  id: 'an-1',
  code: 'PT-01',
  projectId: 'p1',
  inspectionId: 'insp-1',
  type: 'Ponto Quente',
  deltaT: 25,
  severity: 'Médio',
  status: 'Pendente',
  irUrl: '',
  rgbUrl: '',
  boundingBox: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 },
  createdAt: '2026-04-20T00:00:00.000Z',
  updatedAt: '2026-04-20T00:00:00.000Z',
  ...overrides,
});
