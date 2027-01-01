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

  test('VOI-2 · à l’impression, ni le menu ni un chapitre ne garde son ombre', async ({ page }) => {
    await page.setViewportSize(ORDINATEUR);
    await ouvrirSurLaScene(page, '/');
    const ombres = page.locator('.asili-nav, .projet .dit, .nom .dit');
    const fonds = (): Promise<readonly string[]> =>
      ombres.evaluateAll((elements) =>
        elements
          .map((element) => getComputedStyle(element, '::before'))
          .filter(({ display, content }) => display !== 'none' && content !== 'none')
          .map(({ backgroundImage }) => backgroundImage),
      );
    await expect(ombres).toHaveCount(6);
    expect(await fonds()).toHaveLength(6);
    await page.emulateMedia({ media: 'print' });

    expect(await fonds()).toEqual([]);
  });
});
