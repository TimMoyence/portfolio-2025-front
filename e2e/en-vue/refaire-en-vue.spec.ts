import { expect, test } from '@playwright/test';
import {
  NIVEAUX_JOUES,
  hypotheseNumero,
  poserLHypothese,
  repondre,
} from '../formations/repondre-aux-hypotheses';
import { attendreAngular } from '../vitrine/ouvrir';
import { attendreDansLEcran, poserAuBasDeLEcran, surChaqueEcran } from './dans-l-ecran';

test.describe('ETA-6 · la réponse au refaire et sa leçon viennent dans l’écran', () => {
  surChaqueEcran(() => {
    for (const [slug, total] of Object.entries(NIVEAUX_JOUES)) {
      for (let rang = 0; rang < total; rang += 1) {
        test(`${slug}, refaire de l’hypothèse ${rang + 1} validé au bas de l’écran → verdict et leçon entre l’en-tête et le bas visible`, async ({
          page,
        }) => {
          await page.goto(`/formations/${slug}`);
          await attendreAngular(page);
          await expect(page.locator('.cookie-banner')).toBeVisible();
          await poserLHypothese(page, rang, 0);
          const refaire = hypotheseNumero(page, rang).locator('xpath=..').locator('.refaire');
          await repondre(refaire, [0]);
          const bouton = refaire.getByRole('button', { name: 'Je valide' });
          await poserAuBasDeLEcran(page, bouton);

          await bouton.click();

          await attendreDansLEcran(page, refaire.locator('.refaire__verdict'));
          await attendreDansLEcran(page, refaire.locator('.refaire__lecon'));
        });
      }
    }
  });
});
