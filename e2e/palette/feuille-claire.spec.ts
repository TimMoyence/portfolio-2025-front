import { expect, test, type Page } from '@playwright/test';
import { contrastesInsuffisants } from '../../src/testing/texte/contrastes-insuffisants';
import { intercepterApi, ouvrirUneSession, servirSansContenu } from '../fixtures';
import { parcourir } from '../vitrine/sondes-de-style';
import { ouvrir } from '../vitrine/ouvrir';
import { BLANC_FROID } from './blanc-froid';
import { NUIT, basDuMenu, defilerA, fondA, fondsAuBordGauche } from './nuit';
import { SESSION, SLUG, installerLePupitre, ouvrirLePupitre } from './pupitre';

const PAGES_DE_LECTURE = ['/formations/prompt-grand-public'];

const ouvrirEtParcourir = async (page: Page, chemin: string): Promise<void> => {
  await ouvrir(page, chemin);
  await parcourir(page);
};

const titre = (page: Page) => page.locator('main h1, main h2').first();

const PAPIER = 'rgb(236, 239, 240)';

const hautDuPapier = (page: Page): Promise<number> =>
  page.locator('main .papier').evaluate((papier) => papier.getBoundingClientRect().top);

const auBas = (page: Page): Promise<void> =>
  page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));

const inchangee = async (page: Page): Promise<void> => {
  await expect(page.locator('html')).toHaveCSS('background-color', BLANC_FROID);
  expect(await fondsAuBordGauche(page, 700)).not.toContain(NUIT);
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('NTE-2 · la lecture sur papier clair', () => {
  test.describe('pages de lecture', () => {
    test.beforeEach(async ({ page }) => {
      await intercepterApi(page, servirSansContenu);
    });

    for (const chemin of PAGES_DE_LECTURE) {
      test(`NTE-2 · ${chemin} à 1440 px : titre sur la nuit, papier sur toute la largeur`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await ouvrirEtParcourir(page, chemin);
        const lecture = (await hautDuPapier(page)) + 60;

        await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
        expect(await fondA(page, 3, (await basDuMenu(page)) + 40)).toBe(NUIT);
        expect([await fondA(page, 3, lecture), await fondA(page, 1425, lecture)]).toEqual([
          PAPIER,
          PAPIER,
        ]);
        expect(await page.locator('app-root').evaluate(contrastesInsuffisants)).toEqual([]);
      });

      test(`NTE-2 · ${chemin} à 390 px : papier sur toute la largeur, nuit sous le menu et au pied`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await ouvrirEtParcourir(page, chemin);
        const lecture = (await hautDuPapier(page)) + 60;

        expect([await fondA(page, 1, lecture), await fondA(page, 388, lecture)]).toEqual([
          PAPIER,
          PAPIER,
        ]);
        expect(await fondA(page, 195, 5)).toBe(NUIT);
        await auBas(page);
        expect(await fondA(page, 1, 840)).toBe(NUIT);
        expect(await page.locator('app-root').evaluate(contrastesInsuffisants)).toEqual([]);
      });
    }

    test('NTE-2 · une formation défilée de 30 px puis de 900 px : le menu se lit sur la nuit puis sur le papier', async ({
      page,
    }) => {
      await ouvrirEtParcourir(page, '/formations/prompt-grand-public');
      const menu = page.locator('nav.asili-nav');
      for (const [y, surPapier] of [
        [30, 0],
        [900, 1],
      ]) {
        await defilerA(page, y);
        await expect(page.locator('nav.asili-nav.sur-papier')).toHaveCount(surPapier);
        expect(await menu.evaluate(contrastesInsuffisants), `${y} px`).toEqual([]);
      }
      await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
    });
  });

  test.describe('cours inchangés', () => {
    test('NTE-2 · /formations/b1-01-proportions-pourcentages mène à la salle, restée claire', async ({
      page,
    }) => {
      await ouvrirUneSession(page);
      await page.goto('/formations/b1-01-proportions-pourcentages');
      await expect(page).toHaveURL(/\/cours\/rejoindre\?cours=b1-01-proportions-pourcentages$/);
      await expect(titre(page)).toBeVisible();

      await inchangee(page);
    });

    test('NTE-2 · le pupitre et la synthèse : fond clair, menu foncé, pied de page clair', async ({
      page,
    }) => {
      await installerLePupitre(page);
      await ouvrirLePupitre(page);
      await inchangee(page);

      await page.goto(`/cours/seance/${SESSION}/synthese`);
      await expect(titre(page)).toBeVisible();
      await inchangee(page);
      await expect(page.locator('.asili-nav .asili-logo__name').first()).toHaveCSS(
        'color',
        'rgb(10, 18, 32)',
      );
      await auBas(page);
      expect(await fondsAuBordGauche(page, 700)).toEqual([BLANC_FROID]);
    });

    test('NTE-2 · le livret : jamais de nuit', async ({ page }) => {
      await installerLePupitre(page);
      await page.goto(`/cours/presenter/${SLUG}/livret`);
      await expect(page.locator('app-cours-livret')).toBeAttached();

      await expect(page.locator('html')).toHaveCSS('background-color', BLANC_FROID);
    });
  });
});
