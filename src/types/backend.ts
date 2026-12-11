/**
 * Tipos espelhados do Back-end (vision-back) para garantir alinhamento no Front-end.
 * Datas chegam sempre como string ISO, pois o Firestore/fireorm serializa `Date` em JSON.
 */

/**
 * Espelho de SubUnit em src/models/project.ts (vision-back).
 */
export interface BackendSubUnit {
  id: string;
  name: string;
  capacity: string;
  moduleCount: string;
  stringCount: string;
  inverterModel: string;
  layoutFileUri?: string;
  layoutFileCloudinaryUrl?: string;
}

/**
 * Pose da câmera (GPS + altitude + ângulo do gimbal) no momento da
 * captura, extraída do XMP da DJI — espelho de CameraPose em
 * src/models/project.ts (vision-back). Usada por utils/cameraProjection.ts
 * para calcular onde uma anomalia cai na foto de referência da usina.
 */
export interface CameraPose {
  lat: number;
  lng: number;
  relativeAltitude: number;
  gimbalYaw: number;
  gimbalPitch: number;
  gimbalRoll: number;
  focalLength35mm: number;
  imageWidth: number;
  imageHeight: number;
}

export interface OverviewPhoto {
  url: string;
  cloudinaryUrl?: string;
  pose: CameraPose;
}

/**
 * Dados extraídos automaticamente do PDF de layout (planta de distribuição
 * de strings) via IA multimodal — ver docs/layout_extraction.md no back.
 * Todo campo é opcional: nem todo documento traz todos os dados, e a IA
 * nunca inventa um valor que não está escrito no documento.
 */
export interface ExtractedLayoutData {
  name?: string;
  capacity?: string;
  moduleCount?: string;
  stringCount?: string;
  inverterModel?: string;
}

export interface LayoutExtractionResult {
  layoutFileCloudinaryUrl: string;
  extracted: ExtractedLayoutData | null;
  extractionError?: string;
}

export interface Project {
  id: string;
  name: string;
  assetType: 'UFV' | 'COMPLEXO';
  currentStep: number; // 0 a 8
  subUnits?: BackendSubUnit[];
  overviewPhoto?: OverviewPhoto;
  financials?: {
    capacity?: number; // Campo legado, ausente no modelo real do back — preferir subUnits[].capacity
    equipmentCost?: string;
    installationCost?: string;
    proposalValue?: string;
    proposalDate?: string;
    clientName?: string;
  };
  execution?: {
    location?: string; // Campo legado, ausente no modelo real do back
    pilotName?: string;
    flightDate?: string;
    executionStartDate?: string;
    executionEndDate?: string;
    teamNotes?: string;
    reportNotes?: string;
  };
  timestamps?: {
    createdAt: string;
    lastUpdated: string;
  };
}

/**
 * Espelho de src/models/anomaly.ts (vision-back).
 * Atenção: timestamps chega aninhado (timestamps.createdAt/updatedAt),
 * diferente do formato plano usado em src/types/anomalies.ts no front.
 */
export interface BackendAnomaly {
  id: string;
  code?: string; // Identificador curto e sequencial por projeto (ex: PT-01) — ausente em dados criados antes dessa feature
  projectId: string;
  inspectionId: string;
  type: string;
  confidence?: number; // 0 a 1 — ausente em dados criados antes dessa feature
  deltaT: number;
  severity: 'Crítico' | 'Médio' | 'Baixo';
  status: 'Pendente' | 'Em Análise' | 'Falso Positivo' | 'Resolvido';
  detectionSource?: 'roboflow' | 'custom-model' | 'ambos';
  // Localização Hierárquica (Regra 9) — mapeamento manual do ativo, não
  // preenchido pelo pipeline de IA atual; ausente na maior parte dos dados reais.
  location?: {
    route: string;
    string: string;
    position: 'superior' | 'inferior';
  };
  coordinates?: {
    lat: number;
    lng: number;
  };
  irUrl: string;
  irCloudinaryUrl?: string;
  rgbUrl: string;
  rgbCloudinaryUrl?: string;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  affectedArea?: number;
  timestamps: {
    createdAt: string;
    updatedAt: string;
  };
}

/**
 * Espelho de src/models/inspection.ts (vision-back).
 */
export interface BackendInspection {
  id: string;
  unitId: string;
  projectId: string;
  status: 'Aguardando Upload' | 'Em Processamento' | 'Concluída';
  inspector: string;
  healthScore?: number;
  technicalData: {
    envTemp: string;
    envWind: string;
    envClouds: string;
    envIrradiance?: string;
    cameraModel: string;
    cameraResolution?: string;
    droneModel?: string;
    calibrationValidUntil?: string;
    emissivity: string;
    reflectedTemp?: string;
    technique?: string;
    viewAngle?: string;
    standards: string;
  };
  timestamps: {
    createdAt: string;
    processedAt?: string;
  };
}
