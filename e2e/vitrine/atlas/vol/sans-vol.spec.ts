import { expect, test, type Page } from '@playwright/test';
import {
  arriverSurLAccueil,
  choisirMusaium,
  exigerLAccueil,
  exigerLaFiche,
  exigerLaLyreDerriereLaTete,
  instantsDeVol,
  lienDe,
} from './vol';

const animations = (page: Page): Promise<number> =>
  page.evaluate(() => document.getAnimations().length);

test.describe('VOL-3 · aucun vol en mouvement réduit', () => {
  test.beforeEach(async ({ page }) => {
    await arriverSurLAccueil(page);
  });

  test.describe('réglage actif à l arrivée', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('VOL-3 · Musaium choisi puis Précédent : même focus, aucun vol, aucune animation', async ({
      page,
    }) => {
      await choisirMusaium(page);
      expect(await animations(page)).toBe(0);
      await exigerLaLyreDerriereLaTete(page);

      await page.goBack();
      await exigerLAccueil(page);
      await expect(lienDe(page, 'Musaium')).toBeFocused();
      expect(await animations(page)).toBe(0);
      expect(await instantsDeVol(page)).toEqual([]);
    });
  });

  test('VOL-3 · réglage activé pendant un vol : la fiche s affiche aussitôt', async ({ page }) => {
    await lienDe(page, 'Musaium').click();
    await expect(page.locator('html')).toHaveAttribute('data-vol', 'aller');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await exigerLaFiche(page, 'musaium', 'Musaium');

    const vol = await instantsDeVol(page);
    expect(vol.filter(({ temps }) => temps - vol[0].temps >= 1000)).toEqual([]);
  });
});
