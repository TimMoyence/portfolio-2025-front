import { expect, test } from '@playwright/test';
import { NIVEAUX_JOUES } from '../../formations/repondre-aux-hypotheses';
import { baseSsr, exigerLaPorteSsr } from '../../porte-ssr';

const ECART = 32;

test.describe('FOR-3 · sans JavaScript, les étapes se suivent sans se toucher', () => {
  exigerLaPorteSsr();
  test.use({ javaScriptEnabled: false });

  for (const [slug, total] of Object.entries(NIVEAUX_JOUES)) {
    test(`FOR-3 · ${slug} : chaque hypothèse se détache de la précédente`, async ({ page }) => {
      await page.goto(`${baseSsr}/formations/${slug}`);
      const hypotheses = page.locator('.hypothese');
      await expect(hypotheses).toHaveCount(total);

      const boites = await Promise.all(
        (await hypotheses.all()).map((hypothese) => hypothese.boundingBox()),
      );
      const ecarts = boites
        .slice(1)
        .map(
          (boite, rang) => (boite?.y ?? 0) - (boites[rang]?.y ?? 0) - (boites[rang]?.height ?? 0),
        );
      expect(Math.min(...ecarts)).toBeGreaterThanOrEqual(ECART);
    });
  }
});
