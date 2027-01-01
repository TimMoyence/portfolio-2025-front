import { expect, type Page } from '@playwright/test';
import { contrastesInsuffisants } from '../../src/testing/texte/contrastes-insuffisants';
import { test } from '../taille-du-texte/navigateur-regle';
import { attendreAngular, ouvrir, ouvrirLeTiroir, sansContenu } from '../vitrine/ouvrir';
import { NUIT, defilerA } from './nuit';

const LIENS = '.asili-nav__links a.asili-nav__link';

const textesFaibles = (page: Page): Promise<readonly string[]> =>
  page.locator('nav.asili-nav').evaluate(contrastesInsuffisants);

const ouvrirEnHaut = async (page: Page, chemin: string): Promise<void> => {
  await sansContenu(page);
  await ouvrir(page, chemin);
  await attendreAngular(page);
};

const lireLeTiroir = async (page: Page, fenetre: { width: number; height: number }) => {
  await page.setViewportSize(fenetre);
  await ouvrirEnHaut(page, '/');
  await ouvrirLeTiroir(page);
  const tiroir = page.locator('.asili-nav__links');
  return {
    fond: await tiroir.evaluate((element) => getComputedStyle(element).backgroundColor),
    faibles: await tiroir.evaluate(contrastesInsuffisants),
  };
};

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 720 } });

test.describe('TET-2 · le menu se lit sur le quai, sur le papier et sur le pied de page', () => {
  for (const chemin of ['/', '/offer', '/projets/atlanticbike', '/contact', '/terms']) {
    test(`TET-2 · ${chemin} : lisible en haut, au bord du papier, dessous et tout en bas`, async ({
      page,
    }) => {
      await ouvrirEnHaut(page, chemin);
      const hauteurs = await page.evaluate(() => {
        const bord = document.querySelector('.papier')?.getBoundingClientRect().top ?? 300;
        const bas = document.documentElement.scrollHeight - innerHeight;
        return [0, bord - 40, bord, bord + 200, bas].map(Math.round);
      });

      for (const y of hauteurs) {
        await defilerA(page, y);
        await expect.poll(() => textesFaibles(page), { message: `${y} px` }).toEqual([]);
      }
      expect(hauteurs.at(-1)).toBeGreaterThan(hauteurs[0]);
    });
  }

  test('TET-2 · la navigation garde un menu lisible, à l aller comme au retour', async ({
    page,
  }) => {
    await ouvrirEnHaut(page, '/');
    await page.getByTestId('bandeau-cookies-compris').click();
    await page.locator('footer a[href$="/terms"]').click();
    await expect(page).toHaveURL(/\/terms$/);
    await expect.poll(() => textesFaibles(page)).toEqual([]);

    await page.goBack();
    await expect(page.locator('app-home')).toBeVisible();
    await expect.poll(() => textesFaibles(page)).toEqual([]);
  });

  test('TET-2 · /offer : le lien actif, le survol et le focus se lisent', async ({ page }) => {
    await ouvrirEnHaut(page, '/offer');
    await expect(page.locator(`${LIENS}.active`)).toHaveCount(1);

    await page.locator(LIENS).last().hover();
    expect(await textesFaibles(page)).toEqual([]);
    await page.mouse.move(640, 600);
    for (let rang = 0; rang < 9; rang++) {
      await page.keyboard.press('Tab');
      expect(await textesFaibles(page), `focus ${rang}`).toEqual([]);
    }
  });

  test('TET-2 · / à 375 px : le tiroir se lit sur la nuit', async ({ page }) => {
    const tiroir = await lireLeTiroir(page, { width: 375, height: 812 });

    expect(tiroir).toEqual({ fond: NUIT, faibles: [] });
  });

  test('TET-2 · navigateur réglé à 20 px, 1200 px de large : le tiroir se lit', async ({
    enTexteDe,
  }) => {
    const tiroir = await enTexteDe(20, (page) => lireLeTiroir(page, { width: 1200, height: 800 }));

    expect(tiroir).toEqual({ fond: NUIT, faibles: [] });
  });
});
