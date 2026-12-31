import { expect, test } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';
import { attendreUnNouveauDessin, ouvrirSurLaScene } from '../lieu/scene';
import { horizonReleve, observerLHorizon } from './horizon';

test.describe('QA-4 · au téléphone, le projet se montre au-dessus de son titre', () => {
  for (const [taille, chemin, attendu] of [
    [TELEPHONE, '/projets/atlanticbike', true],
    [TELEPHONE, '/projets/musaium', true],
    [TELEPHONE, '/offer', false],
    [ORDINATEUR, '/projets/atlanticbike', false],
  ] as const) {
    test(`QA-4 · ${chemin} en ${taille.width} px, ${attendu ? 'image relevée' : 'cadrage inchangé'}`, async ({
      page,
    }) => {
      await page.setViewportSize(taille);
      await observerLHorizon(page);
      await ouvrirSurLaScene(page, chemin);
      await attendreUnNouveauDessin(page);

      if (attendu) await expect.poll(() => horizonReleve(page)).toBeGreaterThan(0.1);
      else expect(await horizonReleve(page)).toBeLessThan(0.001);
    });
  }
});
