import { expect, test, type Page } from '@playwright/test';
import { DANS_L_ECRAN, placeDe } from '../en-vue/bornes';
import { ouvrir, sansContenu } from '../vitrine/ouvrir';
import { PAGES_A_HEROS } from './pages-a-heros';

const FENETRES = [
  { width: 1677, height: 855 },
  { width: 1440, height: 789 },
  { width: 1280, height: 720 },
] as const;

const lignesDuTitre = (page: Page): Promise<number> =>
  page
    .locator('.hero h1')
    .evaluate((titre) =>
      Math.round(
        titre.getBoundingClientRect().height / parseFloat(getComputedStyle(titre).lineHeight),
      ),
    );

test.describe('HER-2 · le héros tient dans l écran', () => {
  for (const chemin of PAGES_A_HEROS) {
    test(`HER-2 · ${chemin} : le héros se lit sans défiler, bandeau cookies fermé`, async ({
      page,
    }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      await page.locator('.cookie-banner').getByRole('button').first().click();
      await expect(page.locator('.cookie-banner')).toBeHidden();
      await page.evaluate(() => document.fonts.ready);

      const aLire =
        chemin === '/' ? ['.hero h1', '.hero .lead', '.hero-cta'] : ['.hero h1', '.hero .lead'];
      for (const fenetre of FENETRES) {
        await page.setViewportSize(fenetre);
        for (const selecteur of aLire) {
          expect
            .soft(
              await placeDe(page.locator(selecteur)),
              `${selecteur} en ${fenetre.width} × ${fenetre.height}`,
            )
            .toBe(DANS_L_ECRAN);
        }
        if (chemin === '/') {
          expect
            .soft(await lignesDuTitre(page), `lignes en ${fenetre.width} × ${fenetre.height}`)
            .toBe(3);
        }
      }
    });
  }
});
