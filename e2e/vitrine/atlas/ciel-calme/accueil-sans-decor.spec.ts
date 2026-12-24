import { expect, test } from '@playwright/test';
import {
  ETOILES_ET_POINTS,
  marquesDessinees,
  placer,
  sansMouvement,
  surUnGrandEcran,
} from '../../mouvement/toile';
import { ouvrir } from '../../ouvrir';

surUnGrandEcran();
sansMouvement();

test.describe('CAL-2 · aucune figure de décor', () => {
  for (const [endroit, selecteur] of [
    ['en tête', '.hero'],
    ['sur le problème', 'section.probleme'],
    ['sur la FAQ', 'app-asili-faq section'],
    ['sur la bande d appel', '.cta'],
  ]) {
    test(`CAL-2 · accueil, ${endroit} : des points, et les treize projets`, async ({ page }) => {
      await ouvrir(page, '/');
      await placer(page, selecteur, 0);
      await page.clock.runFor(300);

      expect((await marquesDessinees(page)).at(-1)).toBe(ETOILES_ET_POINTS);
      await expect(page.locator('.atlas__figure')).toHaveCount(13);
    });
  }
});
