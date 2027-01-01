import { expect, test } from '@playwright/test';
import { ouvrirSurLaScene } from '../lieu/scene';

const QUATORZE_POUCES = { width: 1440, height: 853 };

test.describe('BAC-1 · le bandeau cookies laisse lire le récit', () => {
  test('BAC-1 · en 14 pouces, l’accès au projet reste au-dessus du bandeau', async ({ page }) => {
    await page.setViewportSize(QUATORZE_POUCES);
    await ouvrirSurLaScene(page, '/');
    const bandeau = page.locator('.cookie-banner');
    await expect(bandeau).toBeVisible();
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), 853 * 1.3);

    const lien = await page
      .locator('[data-chapitre="atlanticbike"]')
      .getByRole('link', { name: 'Découvrir le projet' })
      .boundingBox();
    const bande = await bandeau.boundingBox();

    expect((lien?.y ?? Infinity) + (lien?.height ?? 0)).toBeLessThanOrEqual(bande?.y ?? 0);
  });
});
