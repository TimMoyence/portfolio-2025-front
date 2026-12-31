import { expect, test } from '@playwright/test';
import { ouvrirSurLaScene } from '../lieu/scene';

const FENETRES = [
  { width: 1440, height: 720 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
];

test.describe('BAC-2 · aucune action du récit ne passe sous le bandeau cookies', () => {
  for (const fenetre of FENETRES) {
    test(`BAC-2 · chaque chapitre, à ${fenetre.width} × ${fenetre.height}`, async ({ page }) => {
      await page.setViewportSize(fenetre);
      await ouvrirSurLaScene(page, '/');
      await expect(page.locator('.cookie-banner')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const caches = await page.locator('app-home .vue').evaluateAll((chapitres) => {
        const haut = document.querySelector('.cookie-banner')?.getBoundingClientRect().top ?? 0;
        return chapitres.flatMap((chapitre) => {
          scrollTo({
            top: chapitre.getBoundingClientRect().top + scrollY + 8,
            behavior: 'instant',
          });
          const bas = [...chapitre.querySelectorAll('.dit :is(a, button, input)')].map(
            (action) => action.getBoundingClientRect().bottom,
          );
          const depasse = Math.round(Math.max(...bas) - haut);
          return depasse > 0 ? [`${chapitre.getAttribute('data-chapitre')} : ${depasse} px`] : [];
        });
      });

      expect(caches).toEqual([]);
    });
  }
});
