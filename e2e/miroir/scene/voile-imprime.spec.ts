import { expect, test } from '@playwright/test';
import { ORDINATEUR } from '../../vitrine/ouvrir';
import { ouvrirSurLaScene } from '../lieu/scene';

test.describe('VOI-2 · le voile de lecture ne s’imprime pas', () => {
  test('VOI-2 · accueil en scène, à l’impression, aucun voile sur le texte', async ({ page }) => {
    await page.setViewportSize(ORDINATEUR);
    await ouvrirSurLaScene(page, '/');
    await page.emulateMedia({ media: 'print' });

    const affichage = await page
      .locator('app-home')
      .evaluate((accueil) => getComputedStyle(accueil, '::before').display);

    expect(affichage).toBe('none');
  });
});
