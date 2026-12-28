import { expect, type Page } from '@playwright/test';
import { contrastesInsuffisants } from '../../src/testing/texte/contrastes-insuffisants';
import { intercepterApi, servirRefus, servirSansContenu } from '../fixtures';
import { baseSsr, exigerLaPorteSsr } from '../porte-ssr';
import { FICHES_DES_PROJETS } from '../sondes-de-style';
import { test } from '../taille-du-texte/navigateur-regle';
import { PAGES_A_HEROS } from '../taille-du-texte/pages-a-heros';
import { JUILLET } from '../vitrine/atlas/accueil/atlas';
import { ouvrir, sansContenu } from '../vitrine/ouvrir';
import { NUIT, basDuMenu, fondsAuBordGauche, revenirAlAccueil, servirLaSession } from './nuit';

const PAGES_SANS_TETE_DE_NUIT = [
  '/login',
  '/terms',
  '/formations',
  FICHES_DES_PROJETS[0],
  '/articles/une-adresse-sans-article',
  '/une-adresse-inconnue',
];

const FENETRES = [
  { width: 375, height: 812 },
  { width: 1280, height: 720 },
] as const;

const hautDe = (page: Page, selecteur: string): Promise<number> =>
  page
    .locator(selecteur)
    .first()
    .evaluate((element) => element.getBoundingClientRect().top);

const exigerLaNuitDesLeHaut = async (page: Page): Promise<void> => {
  await expect(page.locator('.hero')).toHaveCSS('background-color', NUIT);
  expect(await hautDe(page, '.hero')).toBe(0);
  expect(await fondsAuBordGauche(page, 700)).toEqual([NUIT]);
};

const exigerLeSurtitreSousLeMenu = async (page: Page): Promise<void> => {
  await page.evaluate(() => document.fonts.ready);
  for (const fenetre of FENETRES) {
    await page.setViewportSize(fenetre);
    expect(await hautDe(page, '.hero .kicker'), `${fenetre.width} px`).toBeGreaterThanOrEqual(
      await basDuMenu(page),
    );
  }
};

const lireLeBandeau = async (page: Page, bandeau: string) => {
  await expect(page.getByTestId(bandeau)).toBeVisible();
  const haut = await hautDe(page, `[data-testid="${bandeau}"]`);
  return {
    sousLeMenu: haut >= (await basDuMenu(page)),
    avantLaTete: haut < (await hautDe(page, '.hero')),
    fonds: await fondsAuBordGauche(page, 700),
  };
};

const POSE_SUR_LA_NUIT = { sousLeMenu: true, avantLaTete: true, fonds: [NUIT] };

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(({ page }) => page.clock.setFixedTime(new Date(JUILLET)));

test.describe('TET-1 · les pages de vente s ouvrent sur la nuit', () => {
  for (const chemin of PAGES_A_HEROS) {
    test(`TET-1 · ${chemin} : la nuit dès 0 px, chaque texte de la tête se lit`, async ({
      page,
    }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);

      await exigerLaNuitDesLeHaut(page);
      expect(await page.locator('.hero').evaluate(contrastesInsuffisants)).toEqual([]);
      await exigerLeSurtitreSousLeMenu(page);
    });
  }

  test('TET-1 · / : l accent du titre est menthe', async ({ page }) => {
    await sansContenu(page);
    await ouvrir(page, '/');

    await expect(page.locator('.hero-title .accent')).toHaveCSS('color', 'rgb(169, 229, 216)');
  });

  test('TET-1 · /presentation : les lignes clé/valeur se lisent sur la nuit', async ({ page }) => {
    await sansContenu(page);
    await ouvrir(page, '/presentation');

    await expect(page.locator('.hero-meta-rows')).toBeVisible();
    await expect(page.locator('.hero')).toHaveCSS('background-color', NUIT);
    expect(await page.locator('.hero-meta-rows').evaluate(contrastesInsuffisants)).toEqual([]);
  });

  test.describe('sans script', () => {
    exigerLaPorteSsr();
    test.use({ javaScriptEnabled: false });

    test('TET-1 · TET-2 · la nuit et le menu clair sont dans le HTML servi', async ({ page }) => {
      await page.goto(`${baseSsr}/fr`);

      await expect(page.locator('.hero')).toHaveCSS('background-color', NUIT);
      expect((await page.locator('.hero').boundingBox())?.y).toBe(0);
      expect(await page.locator('nav.asili-nav').evaluate(contrastesInsuffisants)).toEqual([]);
    });
  });

  test.describe('avant la feuille complète', () => {
    exigerLaPorteSsr();

    for (const chemin of PAGES_A_HEROS) {
      test(`TET-1 · TET-2 · ${chemin} : la nuit et le menu clair tiennent sur le seul CSS critique`, async ({
        page,
      }) => {
        await sansContenu(page);
        await page.route('**/styles-*.css', (route) => route.abort());
        await page.goto(`${baseSsr}/fr${chemin}`);

        await expect(page.locator('.hero')).toHaveCSS('background-color', NUIT);
        expect(await page.locator('nav.asili-nav').evaluate(contrastesInsuffisants)).toEqual([]);
      });
    }
  });

  for (const chemin of PAGES_SANS_TETE_DE_NUIT) {
    test(`TET-1 · ${chemin} : la nuit sous le menu, sans tête`, async ({ page }) => {
      await sansContenu(page);
      await page.goto(chemin);
      await expect(page.locator('main h1, main h2').first()).toBeVisible();

      expect(await fondsAuBordGauche(page, 90)).toEqual([NUIT]);
      await expect(page.locator('.hero')).toHaveCount(0);
    });
  }

  test('TET-1 · le bandeau de l adresse à vérifier est posé sur la nuit, sous le menu', async ({
    page,
  }) => {
    await servirLaSession(page, false);
    await ouvrir(page, '/profil');
    await revenirAlAccueil(page);

    expect(await lireLeBandeau(page, 'adresse-a-verifier')).toEqual(POSE_SUR_LA_NUIT);
  });

  test('TET-1 · le bandeau de session est posé sur la nuit, sous le menu', async ({ page }) => {
    await intercepterApi(page, (route, chemin) =>
      chemin.endsWith('/auth/refresh')
        ? servirRefus(route, 503, { title: 'Indisponible' })
        : servirSansContenu(route),
    );
    await page.goto('/profil');
    await expect(page.getByTestId('session-retry')).toBeVisible();
    await revenirAlAccueil(page);

    expect(await lireLeBandeau(page, 'session-retry')).toEqual(POSE_SUR_LA_NUIT);
  });

  test('TET-1 · la bande d appel et la méthode IA portent la même nuit', async ({ page }) => {
    const fondDe = (selecteur: string): Promise<string> =>
      page
        .locator(selecteur)
        .first()
        .evaluate((bande) => getComputedStyle(bande).backgroundColor);
    await sansContenu(page);
    await ouvrir(page, '/presentation');

    expect([await fondDe('.cta'), await fondDe('.ai-method')]).toEqual([NUIT, NUIT]);
  });

  test('TET-1 · navigateur réglé à 20 px : le surtitre reste sous le menu', async ({
    enTexteDe,
  }) => {
    await enTexteDe(20, async (page) => {
      await sansContenu(page);
      await ouvrir(page, '/');
      expect(await fondsAuBordGauche(page, 700)).toEqual([NUIT]);
      await exigerLeSurtitreSousLeMenu(page);
    });
  });
});
