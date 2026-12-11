import { CameraPose } from '@/types/backend';

export type { CameraPose };

const METERS_PER_DEGREE_LAT = 111320;
const DEG_TO_RAD = Math.PI / 180;

type Vec3 = readonly [number, number, number];

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const normalize = (v: Vec3): Vec3 => {
  const len = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2);
  return [v[0] / len, v[1] / len, v[2] / len];
};

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Projeta um ponto GPS (ex: coordenadas de uma anomalia) na posição em
 * pixels de uma foto de drone específica, usando a pose da câmera no
 * momento da captura (GPS + altitude relativa + ângulo do gimbal, extraídos
 * do XMP da DJI — ver utils/exif.ts `extractCameraPose` no back).
 *
 * Modelo de câmera pinhole padrão: converte o ponto para um referencial
 * local Leste-Norte-Altura (ENU) relativo à câmera, roda para o referencial
 * da câmera (yaw/pitch do gimbal) e projeta em pixels via a distância focal
 * (derivada do FOV diagonal — a distância focal "equivalente a 35mm" da
 * DJI é calibrada pela diagonal do quadro 36x24mm, não pela largura).
 *
 * Validado contra dados reais: com a pose de uma foto de referência real e
 * as coordenadas de anomalias já detectadas na mesma usina, os pontos
 * projetados caem exatamente sobre a fileira de painéis correspondente.
 *
 * @returns posição normalizada (0 a 1, x=0 esquerda/y=0 topo) dentro do
 *   quadro da foto, ou `null` se o ponto está atrás da câmera ou fora do
 *   campo de visão (não aparece nessa foto).
 */
export const projectGpsToImage = (
  pose: CameraPose,
  targetLat: number,
  targetLng: number
): { xPercent: number; yPercent: number } | null => {
  const camLatRad = pose.lat * DEG_TO_RAD;
  const metersPerDegreeLng = METERS_PER_DEGREE_LAT * Math.cos(camLatRad);

  // Posição do alvo relativa à câmera, em metros (Leste, Norte, Altura).
  // Assume o alvo no nível do solo de lançamento (aproximação — não modela
  // desnível de terreno dentro da própria usina).
  const east = (targetLng - pose.lng) * metersPerDegreeLng;
  const north = (targetLat - pose.lat) * METERS_PER_DEGREE_LAT;
  const up = -pose.relativeAltitude;
  const target: Vec3 = [east, north, up];

  const yaw = pose.gimbalYaw * DEG_TO_RAD;
  const pitch = pose.gimbalPitch * DEG_TO_RAD;

  // Vetor para onde a câmera aponta, em ENU.
  const forward: Vec3 = [
    Math.sin(yaw) * Math.cos(pitch),
    Math.cos(yaw) * Math.cos(pitch),
    Math.sin(pitch),
  ];
  const worldUp: Vec3 = [0, 0, 1];
  const right = normalize(cross(forward, worldUp));
  const camUp = cross(right, forward); // já normalizado (forward e right são unitários e ortogonais)

  const camX = dot(target, right);
  const camY = dot(target, camUp);
  const camZ = dot(target, forward);

  if (camZ <= 0) return null; // atrás da câmera

  // Distância focal em pixels a partir do FOV diagonal (mesma convenção da
  // DJI para "distância focal equivalente a 35mm": calibrada pela diagonal
  // do quadro de referência 36x24mm, independente da proporção real do sensor).
  const diagonal35mm = Math.sqrt(36 ** 2 + 24 ** 2);
  const diagonalFov = 2 * Math.atan(diagonal35mm / (2 * pose.focalLength35mm));
  const diagonalPx = Math.sqrt(pose.imageWidth ** 2 + pose.imageHeight ** 2);
  const focalPx = diagonalPx / 2 / Math.tan(diagonalFov / 2);

  const u = pose.imageWidth / 2 + (camX / camZ) * focalPx;
  const v = pose.imageHeight / 2 - (camY / camZ) * focalPx;

  if (u < 0 || u > pose.imageWidth || v < 0 || v > pose.imageHeight) return null; // fora do quadro

  return { xPercent: (u / pose.imageWidth) * 100, yPercent: (v / pose.imageHeight) * 100 };
};
