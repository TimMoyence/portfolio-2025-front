import { expect, test } from '@playwright/test';
import { ORDINATEUR, sansContenu } from '../../vitrine/ouvrir';
import {
  attendreLaScene,
  attendreUnNouveauDessin,
  dessins,
  laisserPasser,
  observerLaScene,
} from './scene';

test.describe('LIEU-10 · hors de la vitrine, la scène se repose et revient à la bonne taille', () => {
  test.slow();
  test.use({ viewport: ORDINATEUR });

  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
    await observerLaScene(page);
    await page.goto('/projets');
    await attendreLaScene(page);
    await page.locator('.asili-nav a[href$="/login"]').click();
    await expect(page.locator('canvas:visible')).toHaveCount(0);
  });

  test('LIEU-10 · sur la connexion, plus aucun dessin', async ({ page }) => {
    const avant = await dessins(page);
    await laisserPasser(page, 800);

    expect(await dessins(page)).toBe(avant);
  });

  test('LIEU-10 · fenêtre changée pendant le repos : au retour, l image n est pas étirée', async ({
    page,
  }) => {
    await page.addStyleTag({ content: 'app-lieu { height: 70vh !important; }' });
    await page.setViewportSize({ width: 900, height: 800 });
    await page.goBack();
    await attendreUnNouveauDessin(page);
    await attendreUnNouveauDessin(page);
    const etirement = await page.locator('canvas').evaluate((toile) => {
      const { width, height, clientWidth, clientHeight } = toile as HTMLCanvasElement;
      return Math.abs(width / height - clientWidth / clientHeight);
    });

    expect(etirement).toBeLessThan(0.01);
  });
});
