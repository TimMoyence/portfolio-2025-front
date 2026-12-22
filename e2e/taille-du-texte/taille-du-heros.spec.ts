import { expect, test } from '@playwright/test';
import { ouvrir, sansContenu } from '../vitrine/ouvrir';
import { PAGES_A_HEROS, tailleDe } from './pages-a-heros';

const TAILLES = [
  { fenetre: { width: 1677, height: 855 }, titre: 80, chapo: 20 },
  { fenetre: { width: 1440, height: 789 }, titre: 72, chapo: 20 },
  { fenetre: { width: 1280, height: 720 }, titre: 64, chapo: 19.2 },
  { fenetre: { width: 1280, height: 480 }, titre: 48, chapo: 19.2 },
  { fenetre: { width: 820, height: 1180 }, titre: 48, chapo: 18 },
  { fenetre: { width: 390, height: 844 }, titre: 48, chapo: 18 },
] as const;

test.describe('HER-1 · titre et chapô à leur taille', () => {
  test.beforeEach(({ page }) => sansContenu(page));

  for (const chemin of PAGES_A_HEROS) {
    test(`HER-1 · ${chemin} : la taille suit la largeur et la hauteur de la fenêtre`, async ({
      page,
    }) => {
      await ouvrir(page, chemin);

      const mesures = [];
      for (const { fenetre } of TAILLES) {
        await page.setViewportSize(fenetre);
        mesures.push({
          fenetre,
          titre: Math.round(await tailleDe(page, '.hero h1')),
          chapo: await tailleDe(page, '.hero .lead'),
        });
      }

      expect(mesures).toEqual(TAILLES);
    });
  }

  test('HER-1 · hors du héros, le chapô de /formations garde ses 22 px', async ({ page }) => {
    await page.setViewportSize({ width: 1677, height: 855 });
    await ouvrir(page, '/formations');

    expect(await tailleDe(page, 'main .lead')).toBe(22);
  });
});
