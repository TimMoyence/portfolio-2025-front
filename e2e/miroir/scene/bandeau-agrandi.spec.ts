import { expect } from '@playwright/test';
import { test } from '../../taille-du-texte/navigateur-regle';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';

test.describe('BAC-5 · texte du navigateur agrandi, le bandeau ne couvre pas le bouton', () => {
  for (const taille of [16, 20, 24, 32] as const) {
    test(`BAC-5 · texte à ${taille} px, de 320 à 430 px de large`, async ({ enTexteDe }) => {
      const couverts = await enTexteDe(taille, async (page) => {
        await sansContenu(page);
        await ouvrir(page, '/');
        const bandeau = page.locator('.cookie-banner');
        await expect(bandeau).toBeVisible();
        const appel = page.locator('.ouverture').getByRole('link', { name: 'Parler de mon site' });
        const lus: string[] = [];
        for (const width of [320, 361, 390, 430]) {
          await page.setViewportSize({ width, height: 800 });
          const lien = await appel.boundingBox();
          const bande = await bandeau.boundingBox();
          const depasse = Math.round((lien?.y ?? 0) + (lien?.height ?? 0) - (bande?.y ?? 0));
          if (depasse > 0) lus.push(`${width} px : ${depasse} px couverts`);
        }
        return lus;
      });

      expect(couverts).toEqual([]);
    });
  }
});
