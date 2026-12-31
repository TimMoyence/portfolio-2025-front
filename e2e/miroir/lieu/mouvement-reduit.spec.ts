import { expect, test } from '@playwright/test';
import { ORDINATEUR, sansAnimationNiContenu } from '../../vitrine/ouvrir';
import { attendreLaScene, dessins, laisserPasser, observerLaScene, positions } from './scene';

test.describe('LIEU-3 · en mouvement réduit, la scène est une image', () => {
  test.slow();
  test.use({ viewport: ORDINATEUR });
  sansAnimationNiContenu();

  test.beforeEach(async ({ page }) => {
    await observerLaScene(page);
    await page.goto('/');
    await attendreLaScene(page);
    await page.waitForLoadState('networkidle');
  });

  test('LIEU-3 · la scène se dessine, puis plus rien sans geste', async ({ page }) => {
    expect(await dessins(page)).toBeGreaterThan(0);

    await expect
      .poll(
        async () => {
          const avant = await dessins(page);
          await laisserPasser(page, 800);
          return (await dessins(page)) - avant;
        },
        { timeout: 20_000 },
      )
      .toBe(0);
  });

  test('LIEU-3 · changer de page pose la caméra, sans la faire glisser', async ({ page }) => {
    const avant = await positions(page);
    expect(avant.length).toBeGreaterThan(0);

    await page.locator('a[href$="/projets"]:visible').first().click();
    await expect(page).toHaveURL(/\/projets$/);
    await expect.poll(async () => (await positions(page)).length).toBeGreaterThan(avant.length);
    await laisserPasser(page, 800);

    expect(await positions(page)).toHaveLength(avant.length + 1);
  });
});
