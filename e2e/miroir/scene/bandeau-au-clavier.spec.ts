import { expect, test } from '@playwright/test';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';
import { exigerDesContoursVisibles } from '../contour-au-clavier';

test.describe('BAC-3 · au clavier, l’élément visé se voit sur le bandeau cookies', () => {
  for (const chemin of ['/', '/formations/automatiser-avec-ia']) {
    test(`BAC-3 · ${chemin}`, async ({ page }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      const bandeau = page.locator('.cookie-banner');
      await expect(bandeau).toBeVisible();
      await page.keyboard.press('Tab');

      const contours = await bandeau.locator('a, button').evaluateAll((elements) =>
        elements.map((element) => {
          (element as HTMLElement).focus({ preventScroll: true });
          const { outlineColor, outlineStyle } = getComputedStyle(element);
          const bande = element.closest('.cookie-banner') as Element;
          return { outlineColor, outlineStyle, fond: getComputedStyle(bande).backgroundColor };
        }),
      );

      expect(contours).toHaveLength(2);
      exigerDesContoursVisibles(contours);
    });
  }
});
