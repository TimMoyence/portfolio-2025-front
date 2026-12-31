import { Scene, Texture, TextureLoader, type WebGLRenderer } from 'three';
import { type Station, Stations } from './stations';

const APERCU = 'apercu.webp';
const GRANDE = 'grande.webp';

describe('LIEU-8 · un écran garde sa meilleure image, dans quelque ordre qu elles arrivent', () => {
  let station: Station;
  let arrivees: Map<string, () => Texture>;

  beforeEach(() => {
    arrivees = new Map();
    spyOn(TextureLoader.prototype, 'load').and.callFake((adresse, recevoir) => {
      const image = new Texture<HTMLImageElement>();
      arrivees.set(adresse, () => {
        recevoir?.(image);
        return image;
      });
      return image;
    });
    const rendu = {
      capabilities: { getMaxAnisotropy: () => 1 },
      initTexture: () => undefined,
    } as unknown as WebGLRenderer;
    const stations = new Stations(new Scene(), rendu, [], []);
    stations.dresserLePodium({ cle: 'portail-eg', sources: [APERCU, GRANDE], ratio: 1.6 });
    station = stations.toutes[0];
    stations.charger(station, 1);
    stations.charger(station, 2);
  });

  const arriver = (adresse: string): Texture => (arrivees.get(adresse) as () => Texture)();
  const affichee = (): unknown => station.plan.material.uniforms['m'].value;

  it('LIEU-8 · l aperçu arrivé après la grande image ne la remplace pas', () => {
    const grande = arriver(GRANDE);
    arriver(APERCU);

    expect(affichee()).toBe(grande);
  });

  it('LIEU-8 · la grande image remplace l aperçu', () => {
    arriver(APERCU);
    const grande = arriver(GRANDE);

    expect(affichee()).toBe(grande);
  });

  it('LIEU-8 · la grande image en échec laisse l aperçu', () => {
    const apercu = arriver(APERCU);

    expect(affichee()).toBe(apercu);
  });
});
