import { expect, test, type Page } from '@playwright/test';
import { zAuthResponseDto, zPublishedArticleResponseDto } from '../../contrat/zod.gen';
import { buildRecitDuMatin } from '../../src/testing/factories/article.factory';
import { contrastesInsuffisants } from '../../src/testing/texte/contrastes-insuffisants';
import { intercepterApi, MOCK_SESSION, servirJson, servirSansContenu } from '../fixtures';
import { parcourir } from '../sondes-de-style';
import { ouvrir } from '../vitrine/ouvrir';
import { BLANC_FROID } from './blanc-froid';
import { NUIT, basDuMenu, defilerA, fondA, fondsAuBordGauche } from './nuit';
import { SESSION, SLUG, installerLePupitre, ouvrirLePupitre } from './pupitre';

const ARTICLE = buildRecitDuMatin({ slug: 'recit-sur-la-feuille' });

const PAGES_DE_LECTURE = [
  `/articles/${ARTICLE.slug}`,
  '/formations',
  '/formations/cours',
  '/formations/prompt-grand-public',
  '/privacy',
  '/terms',
  '/login',
  '/une-adresse-inconnue',
];

const ouvrirEtParcourir = async (page: Page, chemin: string): Promise<void> => {
  await ouvrir(page, chemin);
  await parcourir(page);
};

const titre = (page: Page) => page.locator('main h1, main h2').first();

const fondDuTitre = (page: Page): Promise<string> =>
  page.locator('main').evaluate((main) => {
    const fondOpaque = (e: Element | null): string => {
      if (e === null) return 'aucun fond';
      const fond = getComputedStyle(e).backgroundColor;
      return fond.startsWith('rgb(') ? fond : fondOpaque(e.parentElement);
    };
    return fondOpaque(main.querySelector('h1') ?? main.querySelector('h2'));
  });

const auBas = (page: Page): Promise<void> =>
  page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));

const inchangee = async (page: Page): Promise<void> => {
  await expect(page.locator('html')).toHaveCSS('background-color', BLANC_FROID);
  expect(await fondsAuBordGauche(page, 700)).not.toContain(NUIT);
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('NTE-2 · la lecture sur une feuille claire', () => {
  test.describe('pages de lecture', () => {
    test.beforeEach(async ({ page }) => {
      await intercepterApi(page, (route, chemin) => {
        if (chemin.endsWith(`/articles/${ARTICLE.slug}`))
          return servirJson(route, zPublishedArticleResponseDto, ARTICLE);
        return servirSansContenu(route);
      });
    });

    for (const chemin of PAGES_DE_LECTURE) {
      test(`NTE-2 · ${chemin} à 1440 px : feuille claire, nuit de part et d'autre`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await ouvrirEtParcourir(page, chemin);
        const milieu = (await basDuMenu(page)) + 200;

        await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
        expect(await fondDuTitre(page)).toBe(BLANC_FROID);
        expect([await fondA(page, 3, milieu), await fondA(page, 1425, milieu)]).toEqual([
          NUIT,
          NUIT,
        ]);
        expect(await page.locator('app-root').evaluate(contrastesInsuffisants)).toEqual([]);
      });

      test(`NTE-2 · ${chemin} à 390 px : feuille sur toute la largeur, nuit sous le menu et au pied`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await ouvrirEtParcourir(page, chemin);
        const milieu = (await basDuMenu(page)) + 200;

        expect([await fondA(page, 1, milieu), await fondA(page, 388, milieu)]).toEqual([
          BLANC_FROID,
          BLANC_FROID,
        ]);
        expect(await fondA(page, 195, 5)).toBe(NUIT);
        await auBas(page);
        expect(await fondA(page, 1, 840)).toBe(NUIT);
        expect(await page.locator('app-root').evaluate(contrastesInsuffisants)).toEqual([]);
      });
    }

    test('NTE-2 · /terms défilée de 30 px puis de 600 px : le menu reste clair sur nuit', async ({
      page,
    }) => {
      await ouvrirEtParcourir(page, '/terms');
      for (const y of [30, 600]) {
        await defilerA(page, y);
        const fond = await page
          .locator('nav.asili-nav')
          .evaluate((menu) => getComputedStyle(menu).backgroundColor);
        expect(fond, `${y} px`).not.toBe('rgba(0, 0, 0, 0)');
        expect(await page.locator('nav.asili-nav').evaluate(contrastesInsuffisants)).toEqual([]);
      }
      await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
    });

    test('NTE-2 · /articles : la tête reste dans la nuit, le journal est sur la feuille', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await ouvrirEtParcourir(page, '/articles');

      await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
      await expect(page.locator('.hero')).toHaveCSS('background-color', NUIT);
      expect((await page.locator('.hero').boundingBox())?.width).toBeGreaterThan(1400);
      const journal = page.locator('#articles-heading');
      await journal.scrollIntoViewIfNeeded();
      const boite = await journal.boundingBox();
      const y = (boite?.y ?? 0) + (boite?.height ?? 0) / 2;
      expect([await fondA(page, 3, y), await fondA(page, 720, y)]).toEqual([NUIT, BLANC_FROID]);
      expect(await page.locator('main').evaluate(contrastesInsuffisants)).toEqual([]);
    });
  });

  test.describe('cours inchangés', () => {
    test('NTE-2 · /formations/b1-01-proportions-pourcentages mène à la salle, restée claire', async ({
      page,
    }) => {
      await intercepterApi(page, (route, chemin) =>
        chemin.endsWith('/auth/refresh')
          ? servirJson(route, zAuthResponseDto, MOCK_SESSION)
          : servirSansContenu(route),
      );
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
