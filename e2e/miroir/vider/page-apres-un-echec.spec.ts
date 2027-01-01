import { expect, test, type Page } from '@playwright/test';
import { attendreAngular, ORDINATEUR, sansContenu } from '../../vitrine/ouvrir';

const SCRIPTS = /\.js(\?|$)/;

const PARCOURS = [
  {
    depart: '/projets',
    lien: 'nav a[href="/offer"]',
    arrivee: /\/offer$/,
    titre: 'app-offer h1',
  },
  {
    depart: '/cours/rejoindre?cours=b1-01-proportions-pourcentages',
    lien: '[data-testid="etudiant-connexion-formateur"]',
    arrivee: /\/login/,
    titre: '#auth-trigger-log-in',
  },
];

const cliquerSansReseau = async (page: Page, lien: string): Promise<void> => {
  const echec = page.waitForEvent('requestfailed');
  await page.locator(lien).first().click();
  await echec;
};

test.describe('VID-3 · une page qui n’a pas pu se charger s’ouvre au clic suivant', () => {
  test.use({ viewport: ORDINATEUR });

  test.beforeEach(({ page }) => sansContenu(page));

  for (const { depart, lien, arrivee, titre } of PARCOURS) {
    test(`VID-3 · ${depart} : réseau coupé puis revenu, le même lien ouvre la page`, async ({
      page,
    }) => {
      await page.goto(depart);
      await attendreAngular(page);
      await expect(page.locator(lien).first()).toBeVisible();
      await page.waitForLoadState('networkidle');

      await page.route(SCRIPTS, (route) => route.abort());
      await cliquerSansReseau(page, lien);
      await expect(page).not.toHaveURL(arrivee);
      await page.unroute(SCRIPTS);
      await page.locator(lien).first().click();

      await expect(page).toHaveURL(arrivee);
      await expect(page.locator(titre)).toBeVisible();
    });
  }

  test('VID-3 · réseau toujours coupé : la page ouverte reste lisible', async ({ page }) => {
    await page.goto('/projets');
    await attendreAngular(page);
    await page.waitForLoadState('networkidle');
    await page.route('**/*', (route) => route.abort());
    for (let essai = 0; essai < 3; essai++) {
      await cliquerSansReseau(page, 'nav a[href="/offer"]');
    }

    await expect(page).toHaveURL(/\/projets$/);
    await expect(page.locator('app-projets h1')).toBeVisible();
  });
});
