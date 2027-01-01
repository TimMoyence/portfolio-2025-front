import { expect, test } from '@playwright/test';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';
import { contoursSur, exigerDesContoursVisibles } from '../contour-au-clavier';

test.describe('BAC-3 · au clavier, l’élément visé se voit sur le bandeau cookies', () => {
  for (const chemin of ['/', '/formations/automatiser-avec-ia']) {
    test(`BAC-3 · ${chemin}`, async ({ page }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      const bandeau = page.locator('.cookie-banner');
      await expect(bandeau).toBeVisible();
      await page.keyboard.press('Tab');

      const contours = await contoursSur(bandeau.locator('a, button'), '.cookie-banner');

      expect(contours).toHaveLength(2);
      exigerDesContoursVisibles(contours);
    });
  }
});
