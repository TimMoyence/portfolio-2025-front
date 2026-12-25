import { expect, test } from '@playwright/test';
import {
  NIVEAUX_JOUES,
  poserLHypothese,
  refaireLHypothese,
} from '../../formations/repondre-aux-hypotheses';
import { attendreAngular } from '../../vitrine/ouvrir';

test.describe('MES-1 · un cas refait se compte sur le vrai back', () => {
  for (const [slug, total] of Object.entries(NIVEAUX_JOUES)) {
    test(`${slug} → chaque question est connue du serveur, qui répond 204`, async ({ page }) => {
      await page.goto(`/fr/formations/${slug}`);
      await attendreAngular(page);
      for (let rang = 0; rang < total; rang += 1) {
        const compte = page.waitForResponse((reponse) =>
          reponse.url().endsWith(`/ateliers/${slug}/progres`),
        );
        await poserLHypothese(page, rang, 0);
        await refaireLHypothese(page, rang, 0);

        expect((await compte).status()).toBe(204);
      }
    });
  }
});
