import { peindreLaConstellation } from './image-de-constellation';

const NUIT = [0, 0, 80];
const TRAIT = [0, 255, 0];
const CLAIR = [255, 255, 255];

describe('MIE-1 · l image porte le dessin et le nom', () => {
  let hote: HTMLElement;

  beforeEach(() => {
    hote = document.createElement('div');
    hote.style.cssText =
      '--night:rgb(0,0,80);--menthe:rgb(0,255,0);--text-strong:rgb(255,255,255);--font-display:serif';
    document.body.append(hote);
  });

  afterEach(() => hote.remove());

  async function peinte(nom: string, mention?: string): Promise<CanvasRenderingContext2D> {
    const image = await createImageBitmap(
      (await peindreLaConstellation(hote, { nom, trace: [0, 1, 2] }, mention))!,
    );
    const toile = document.createElement('canvas');
    Object.assign(toile, { width: image.width, height: image.height });
    const pinceau = toile.getContext('2d')!;
    pinceau.drawImage(image, 0, 0);
    return pinceau;
  }

  const couleurEn = (pinceau: CanvasRenderingContext2D, x: number, y: number): number[] =>
    Array.from(pinceau.getImageData(x, y, 1, 1).data.slice(0, 3));

  const colonnesDuNom = (pinceau: CanvasRenderingContext2D): number[] => {
    const { width, height } = pinceau.canvas;
    const { data } = pinceau.getImageData(0, height - 200, width, 200);
    return Array.from({ length: width }, (_, x) => x).filter((x) =>
      Array.from({ length: 200 }, (_, y) => data[4 * (y * width + x)]).some((rouge) => rouge > 200),
    );
  };

  it('MIE-1 · fond de nuit, étoile reliée et trait aux couleurs du site', async () => {
    const pinceau = await peinte('Le Voilier');

    expect(couleurEn(pinceau, 2, 2)).toEqual(NUIT);
    expect(couleurEn(pinceau, 27 * 4, 45 * 4)).toEqual(CLAIR);
    expect(couleurEn(pinceau, 49.5 * 4, 37 * 4)).toEqual(TRAIT);
  });

  for (const nom of ['Le Voilier', 'M'.repeat(40)]) {
    it(`MIE-1 · « ${nom} » est peint sans toucher les bords`, async () => {
      const colonnes = colonnesDuNom(await peinte(nom));

      expect(colonnes.length).toBeGreaterThan(0);
      expect(colonnes[0]).toBeGreaterThanOrEqual(70);
      expect(colonnes.at(-1)).toBeLessThanOrEqual(1530);
    });
  }

  for (const [cas, mention, ecrite] of [
    ['sans date', undefined, false],
    ['datée', 'Tracée le 24 décembre 2026', true],
  ] as const) {
    it(`MIE-4 · l image ${cas} : la ligne du bas ${ecrite ? 'la porte' : 'est vide'}`, async () => {
      const pinceau = await peinte('Nom', mention);
      const { width, height } = pinceau.canvas;
      const { data } = pinceau.getImageData(0, height - 72, width, 40);

      expect(data.some((valeur, rang) => rang % 4 === 0 && valeur > 200)).toBe(ecrite);
    });
  }
});
