import { largeursServies, tailleServie } from '../../../testing/fixtures/largeurs-servies';
import { REALISATIONS, variantesDeLaCapture } from './realisations.data';

describe('VIT2-09 · chaque réalisation montre une capture réelle, servie à sa largeur', () => {
  for (const realisation of REALISATIONS) {
    it(`VIT2-09 · ${realisation.slug} : la capture et chacune de ses variantes existent à leur largeur`, async () => {
      const variantes = variantesDeLaCapture(realisation)
        .split(', ')
        .map((variante) => variante.split(' '));
      const attendues: (readonly [string, number])[] = [
        [realisation.image, realisation.largeurDeLaCapture],
        ...variantes.map(([url, largeur]) => [url, Number.parseInt(largeur, 10)] as const),
      ];

      expect(await largeursServies(attendues)).toEqual(attendues);
      expect(await tailleServie(realisation.image)).toEqual([
        realisation.largeurDeLaCapture,
        realisation.hauteurDeLaCapture,
      ]);
      expect(realisation.imageAlt).toMatch(/^Capture /);
    });
  }
});
