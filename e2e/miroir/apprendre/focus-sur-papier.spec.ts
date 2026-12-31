import { expect, test } from '@playwright/test';
import { rapportDeContraste } from '../../../src/testing/rendu/contraste';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';

test.describe('LEC-1 · au clavier, l’élément visé se voit sur le papier', () => {
  for (const chemin of ['/formations', '/articles', '/offer', '/projets']) {
    test(`LEC-1 · ${chemin}`, async ({ page }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      await page.keyboard.press('Tab');
      const vises = page.locator('.papier :is(a, button):visible');
      await expect(vises).not.toHaveCount(0);

      const contours = await vises.evaluateAll((elements) =>
        elements.flatMap((element) => {
          (element as HTMLElement).focus({ preventScroll: true });
          const papier = element.closest('.papier');
          if (!element.matches(':focus-visible') || papier === null) return [];
          const { outlineColor, outlineStyle } = getComputedStyle(element);
          return [{ outlineColor, outlineStyle, fond: getComputedStyle(papier).backgroundColor }];
        }),
      );

      expect(contours.length).toBeGreaterThan(0);
      for (const { outlineColor, outlineStyle, fond } of contours) {
        expect(outlineStyle).toBe('solid');
        expect(rapportDeContraste(outlineColor, fond)).toBeGreaterThanOrEqual(3);
      }
    });
  }
});
