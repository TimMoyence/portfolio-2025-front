import { expect, test } from '@playwright/test';
import { ouvrirEtParcourir } from '../../../sondes-de-style';
import { PAGES_A_HEROS } from '../../../taille-du-texte/pages-a-heros';
import { sansAnimationNiContenu } from '../../ouvrir';

const PERSONNAGE = /\/assets\/images\/audit/;
const PHOTO = "Tim Moyence, fondateur d'Asili Design";

sansAnimationNiContenu();

test.describe('NTE-3 · la vraie photo, jamais le personnage', () => {
  for (const largeur of [390, 1440]) {
    for (const chemin of PAGES_A_HEROS) {
      test(`NTE-3 · ${chemin} à ${largeur} px : le personnage n'est jamais demandé`, async ({
        page,
      }) => {
        const demandes: string[] = [];
        page.on('request', (requete) => {
          if (PERSONNAGE.test(requete.url())) demandes.push(requete.url());
        });
        await page.setViewportSize({ width: largeur, height: 900 });
        await ouvrirEtParcourir(page, chemin);
        await page.waitForLoadState('networkidle');

        expect(demandes).toEqual([]);
      });
    }
  }

  test('NTE-3 · « Votre guide » et À propos montrent la photo de Tim', async ({ page }) => {
    await ouvrirEtParcourir(page, '/');
    await expect(page.locator('.guide').getByRole('img', { name: PHOTO })).toBeVisible();
    await expect(page.locator('.hero img')).toHaveCount(0);

    await ouvrirEtParcourir(page, '/presentation');
    await expect(page.getByRole('img', { name: PHOTO }).first()).toBeVisible();
  });

  for (const chemin of ['/offer', '/contact']) {
    test(`NTE-3 · ${chemin} : aucune image dans la tête`, async ({ page }) => {
      await ouvrirEtParcourir(page, chemin);

      await expect(page.locator('.hero h1')).toBeVisible();
      await expect(page.locator('.hero img')).toHaveCount(0);
    });
  }
});
