import { expect, test, type Page } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';
import { laisserPasser, ouvrirSurLaScene, positions } from '../lieu/scene';

const PAS_D_ECRAN = 0.25;
const AVANCEE_VISIBLE = 0.25;

const avancee = async (page: Page): Promise<number> =>
  Number((await positions(page)).at(-1)?.split(' ')[1]);

const allerA = async (page: Page, y: number): Promise<number> => {
  await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
  await laisserPasser(page, 900);
  return avancee(page);
};

test.describe('CAD-1 · chaque geste de défilement fait avancer dans le récit', () => {
  test.slow();

  for (const fenetre of [ORDINATEUR, TELEPHONE]) {
    test(`CAD-1 · aucun quart d’écran sans mouvement, à ${fenetre.width} px`, async ({ page }) => {
      await page.setViewportSize(fenetre);
      await ouvrirSurLaScene(page, '/');
      const finDuRecit = await page
        .locator('.papier')
        .first()
        .evaluate((papier) => papier.getBoundingClientRect().top + scrollY - 2 * innerHeight);
      const immobiles: number[] = [];
      let avant = await allerA(page, 0);

      for (let ecrans = PAS_D_ECRAN; ecrans * fenetre.height < finDuRecit; ecrans += PAS_D_ECRAN) {
        const apres = await allerA(page, ecrans * fenetre.height);
        if (Math.abs(apres - avant) < AVANCEE_VISIBLE) immobiles.push(ecrans);
        avant = apres;
      }

      expect(immobiles).toEqual([]);
    });
  }

  test('CAD-1 · un peu plus d’un écran suffit pour lire le premier projet', async ({ page }) => {
    await page.setViewportSize(ORDINATEUR);
    await ouvrirSurLaScene(page, '/');
    await allerA(page, ORDINATEUR.height * 1.15);

    await expect(page.locator('[data-chapitre="atlanticbike"] h2')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-chapitre="atlanticbike"] .fixe')).toHaveCSS('opacity', '1');
  });
});
