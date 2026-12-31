import { expect, test } from '@playwright/test';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';

test.describe('BAC-4 · sur un petit téléphone, la réserve couvre tout le bandeau cookies', () => {
  for (const largeur of [320, 340, 360, 390]) {
    test(`BAC-4 · accueil et Contact, à ${largeur} px`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: 700 });
      await sansContenu(page);
      for (const [chemin, bloc] of [
        ['/', '.ouverture .fixe'],
        ['/contact', 'app-asili-hero .hero'],
      ]) {
        await ouvrir(page, chemin);
        const bandeau = page.locator('.cookie-banner');
        await expect(bandeau).toBeVisible();
        const reserve = await page
          .locator(bloc)
          .evaluate((element) =>
            Number.parseFloat(getComputedStyle(element).getPropertyValue('--au-dessus-du-bandeau')),
          );
        const { height } = (await bandeau.boundingBox()) ?? { height: Infinity };

        expect(height, chemin).toBeLessThanOrEqual(reserve);
      }
      const compris = await page.getByTestId('bandeau-cookies-compris').boundingBox();
      expect(compris?.height).toBeGreaterThanOrEqual(44);
    });
  }
});
