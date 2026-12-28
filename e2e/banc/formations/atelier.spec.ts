import { expect, test } from '@playwright/test';
import ATELIERS from '../../../contrat/ateliers-servis.gen.json';
import { FORMATIONS_EN_LIGNE } from '../../../src/app/core/config/formations/formations-en-ligne';
import { suivreVersLAtelier } from '../../formations/etapes/ouvrir-l-etape';
import { erreursDe } from '../../vitrine/ouvrir';

const REPONSE =
  'Je garde un message seulement s’il porte un lien et une date de moins de 48 heures. J’écarte les publicités. Je relis la liste chaque matin.';

const LARGEURS = [375, 1280];

test.describe('NAV-1 · le parcours d’une formation sur le vrai back', () => {
  for (const largeur of LARGEURS) {
    for (const { slug } of FORMATIONS_EN_LIGNE) {
      const atelier = ATELIERS[slug];
      test(`NAV-1 · ${slug} à ${largeur} px : sans clé OpenAI, l’atelier le dit et ouvre le corrigé`, async ({
        page,
      }) => {
        const erreurs = erreursDe(page);
        await page.setViewportSize({ width: largeur, height: 900 });

        await page.goto(`/fr/formations/${slug}`);
        await suivreVersLAtelier(page);
        await page.locator('#atelier-reponse').pressSequentially(REPONSE, { delay: 20 });
        const correction = page.waitForResponse((reponse) =>
          reponse.url().endsWith(`/ateliers/${slug}/corrections`),
        );
        await page.getByRole('button', { name: 'Faire corriger ma réponse' }).click();

        expect(await (await correction).json()).toEqual({ statut: 'indisponible' });
        const premier = page.locator('app-atelier').first();
        await expect(premier.locator('.atelier__echec')).toHaveText(
          'La correction est indisponible pour le moment. Comparez avec le corrigé.',
        );
        await expect(premier.locator('.atelier__corrige p')).toBeVisible();
        await expect(premier.locator('.atelier__corrige p')).toHaveText(atelier.fr.corrige);
        expect(
          await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]),
        ).toEqual([largeur, largeur]);
        expect(erreurs).toEqual([]);
      });
    }
  }

  test('NAV-1 · l’ancienne adresse d’IA solopreneurs ouvre « Automatiser »', async ({ page }) => {
    await page.goto('/fr/formations/ia-solopreneurs');

    await expect(page).toHaveURL(/\/fr\/formations\/automatiser-avec-ia$/);
    await expect(page.locator('h1')).toHaveText('Automatiser une tâche sans perdre la main');
  });
});
