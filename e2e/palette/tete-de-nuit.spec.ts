import { expect, test, type Page } from '@playwright/test';
import { contrastesInsuffisants } from '../../src/testing/texte/contrastes-insuffisants';
import { intercepterApi, servirRefus, servirSansContenu } from '../fixtures';
import { baseSsr, exigerLaPorteSsr } from '../porte-ssr';
import { PAGES_A_HEROS } from '../taille-du-texte/pages-a-heros';
import { ouvrir, sansContenu } from '../vitrine/ouvrir';
import { NUIT, basDuMenu, revenirAlAccueil, servirLaSession } from './nuit';

const hautDe = (page: Page, selecteur: string): Promise<number> =>
  page
    .locator(selecteur)
    .first()
    .evaluate((element) => element.getBoundingClientRect().top);

const lireLeBandeau = async (page: Page, bandeau: string) => {
  await expect(page.getByTestId(bandeau)).toBeVisible();
  const haut = await hautDe(page, `[data-testid="${bandeau}"]`);
  return {
    sousLeMenu: haut >= (await basDuMenu(page)),
    faibles: await page.getByTestId(bandeau).evaluate(contrastesInsuffisants),
  };
};

const SOUS_LE_MENU_ET_LISIBLE = { sousLeMenu: true, faibles: [] };

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('TET-1 · la page s ouvre lisible avant toute feuille de style complète', () => {
  exigerLaPorteSsr();

  for (const chemin of PAGES_A_HEROS) {
    test(`TET-1 · ${chemin} : la nuit, le titre et le menu tiennent sur le seul CSS critique`, async ({
      page,
    }) => {
      await sansContenu(page);
      await page.route('**/styles-*.css', (route) => route.abort());
      await page.goto(`${baseSsr}/fr${chemin}`);

      await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
      expect(await page.locator('main h1').evaluate(contrastesInsuffisants)).toEqual([]);
      expect(await page.locator('nav.asili-nav').evaluate(contrastesInsuffisants)).toEqual([]);
    });
  }
});

test.describe('TET-1 · les bandeaux se posent sous le menu', () => {
  test('TET-1 · adresse à vérifier', async ({ page }) => {
    await servirLaSession(page, false);
    await ouvrir(page, '/profil');
    await revenirAlAccueil(page);

    expect(await lireLeBandeau(page, 'adresse-a-verifier')).toEqual(SOUS_LE_MENU_ET_LISIBLE);
  });

  test('TET-1 · session à rétablir', async ({ page }) => {
    await intercepterApi(page, (route, chemin) =>
      chemin.endsWith('/auth/refresh')
        ? servirRefus(route, 503, { title: 'Indisponible' })
        : servirSansContenu(route),
    );
    await page.goto('/profil');
    await expect(page.getByTestId('session-retry')).toBeVisible();
    await revenirAlAccueil(page);

    expect(await lireLeBandeau(page, 'session-retry')).toEqual(SOUS_LE_MENU_ET_LISIBLE);
  });
});
