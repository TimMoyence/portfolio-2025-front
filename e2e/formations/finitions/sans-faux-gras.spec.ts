import { expect, test } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../../src/app/core/config/formations/formations-en-ligne';
import { fauxGras } from '../../../src/testing/rendu/faux-gras';
import { ouvrirLaFormation } from '../../vitrine/ouvrir';
import { poserLePari } from '../jouer-les-paris';

test.describe('FIN-1 · aucun faux gras sur les intertitres', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    test(`${slug}, premier pari posé → tout texte en Instrument Serif à la graisse 400`, async ({
      page,
    }) => {
      await ouvrirLaFormation(page, slug);
      if ((await page.locator('.pari').count()) > 0) await poserLePari(page, 0, 0);

      expect(await page.locator('article.formation').evaluate(fauxGras)).toEqual([]);
    });
  }
});
