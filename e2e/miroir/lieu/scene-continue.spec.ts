import { expect, test, type Page } from '@playwright/test';
import { attendreAngular, ORDINATEUR, sansContenu } from '../../vitrine/ouvrir';
import { attendreLaScene, attendreUnNouveauDessin, observerLaScene, SCENE_PRETE } from './scene';

const suivre = async (page: Page, chemin: string): Promise<void> => {
  await page.locator(`a[href$="${chemin}"]:visible`).first().click();
  await expect(page).toHaveURL(new RegExp(`${chemin}$`));
};

const marquerLaToile = (page: Page): Promise<void> =>
  page.locator('canvas').evaluate((toile) => toile.setAttribute('data-temoin', 'premiere'));

const verifierLaMemeToile = async (page: Page): Promise<void> => {
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.locator('canvas[data-temoin="premiere"]')).toBeVisible();
};

test.describe('LIEU-1 · une seule scène derrière toute la vitrine', () => {
  test.slow();
  test.use({ viewport: ORDINATEUR });

  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
    await observerLaScene(page);
    await page.goto('/');
    await attendreLaScene(page);
    await marquerLaToile(page);
  });

  test('LIEU-1 · accueil, travaux puis fiche : la même toile, seule dans la page', async ({
    page,
  }) => {
    await suivre(page, '/projets');
    await verifierLaMemeToile(page);

    await suivre(page, '/projets/musaium');
    await verifierLaMemeToile(page);
    await attendreUnNouveauDessin(page);
    await expect(page.locator(SCENE_PRETE)).toHaveCount(1);
  });

  test('LIEU-1 · après la connexion, la toile dessine de nouveau', async ({ page }) => {
    await suivre(page, '/login');
    await expect(page.locator('canvas:visible')).toHaveCount(0);

    await page.goBack();
    await verifierLaMemeToile(page);
    await attendreUnNouveauDessin(page);
  });

  test('LIEU-1 · le retour de Travaux ne laisse ni deux toiles, ni une toile vide', async ({
    page,
  }) => {
    await suivre(page, '/projets');
    await page.goBack();

    await expect(page).toHaveURL(/\/$/);
    await verifierLaMemeToile(page);
    await attendreUnNouveauDessin(page);
  });

  test('LIEU-1 · le retour d’une fiche rend la position de lecture', async ({ page }) => {
    await suivre(page, '/projets');
    await attendreAngular(page);
    const dernier = page.locator('main a[href$="/projets/fourmizzz-suite"]').first();
    await dernier.scrollIntoViewIfNeeded();
    const lecture = await page.evaluate(() => scrollY);
    expect(lecture).toBeGreaterThan(400);

    await dernier.click();
    await expect(page).toHaveURL(/fourmizzz-suite$/);
    await page.goBack();

    await expect
      .poll(async () => Math.abs((await page.evaluate(() => scrollY)) - lecture))
      .toBeLessThan(40);
  });
});
