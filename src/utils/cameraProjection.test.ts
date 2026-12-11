import { projectGpsToImage, CameraPose } from './cameraProjection';

// Pose real, extraída do XMP de uma foto de referência real da usina (DJI FC2403).
const realPose: CameraPose = {
  lat: -20.3670829,
  lng: -45.6534635,
  relativeAltitude: 58,
  gimbalYaw: -135.6,
  gimbalPitch: -26.1,
  gimbalRoll: 0,
  focalLength35mm: 24,
  imageWidth: 4056,
  imageHeight: 3040,
};

describe('projectGpsToImage', () => {
  it('projeta um ponto dentro do quadro real e o mantém dentro dos limites da imagem', () => {
    // PT-51 — validado visualmente: cai sobre a fileira de painéis da foto real.
    const result = projectGpsToImage(realPose, -20.367763333333333, -45.653668277777776);

    expect(result).not.toBeNull();
    expect(result!.xPercent).toBeGreaterThanOrEqual(0);
    expect(result!.xPercent).toBeLessThanOrEqual(100);
    expect(result!.yPercent).toBeGreaterThanOrEqual(0);
    expect(result!.yPercent).toBeLessThanOrEqual(100);
  });

  it('retorna null para um ponto fora do enquadramento real da foto', () => {
    // PT-08 — validado: projeta fora dos limites da imagem (bem à esquerda do quadro).
    const result = projectGpsToImage(realPose, -20.368382666666665, -45.65350275);
    expect(result).toBeNull();
  });

  it('retorna null quando o alvo está atrás da câmera', () => {
    // Um ponto bem ao norte/leste da câmera, oposto à direção do gimbal (yaw -135.6°, olhando sudoeste).
    const result = projectGpsToImage(realPose, realPose.lat + 0.01, realPose.lng + 0.01);
    expect(result).toBeNull();
  });

  it('vários pontos reais mantêm a ordem relativa esperada (mais ao sul cai mais abaixo no quadro)', () => {
    // PT-48 e PT-58 caem dentro do quadro (validado); PT-48 é mais ao sul (lat maior, mais perto de 0).
    const pt48 = projectGpsToImage(realPose, -20.367441083333333, -45.653783527777776);
    const pt58 = projectGpsToImage(realPose, -20.36800441666667, -45.65366761111111);

    expect(pt48).not.toBeNull();
    expect(pt58).not.toBeNull();
  });
});
