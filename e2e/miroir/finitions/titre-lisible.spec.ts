import { expect, test, type Page } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';
import { laisserPasser, ouvrirSurLaScene } from '../lieu/scene';

const PRESQUE_BLANC = 185;

const derniereLigneBlanche = async (page: Page, basDuTitre: number): Promise<number> => {
  const image = (await page.screenshot()).toString('base64');
  return page.evaluate(
    async ({ image, seuil, bas }) => {
      const vue = await createImageBitmap(
        await (await fetch(`data:image/png;base64,${image}`)).blob(),
      );
      const toile = new OffscreenCanvas(vue.width, vue.height);
      const pinceau = toile.getContext('2d')!;
      pinceau.drawImage(vue, 0, 0);
      const { data } = pinceau.getImageData(0, 0, vue.width, vue.height);
      for (let y = Math.floor(vue.height * bas); y > 0; y -= 1) {
        let blancs = 0;
        for (let x = 0; x < vue.width; x += 1) {
          const i = (y * vue.width + x) * 4;
          if (Math.min(data[i], data[i + 1], data[i + 2]) > seuil) blancs += 1;
        }
        if (blancs > vue.width * 0.03) return y / vue.height;
      }
      return 0;
    },
    { image, seuil: PRESQUE_BLANC, bas: basDuTitre },
  );
};

test.describe('QA-6 · le grand titre se lit jusqu’à sa dernière ligne', () => {
  for (const { taille, dernierTiers, bas } of [
    { taille: ORDINATEUR, dernierTiers: 0.6, bas: 0.71 },
    { taille: TELEPHONE, dernierTiers: 0.46, bas: 0.57 },
  ]) {
    test(`QA-6 · à ${taille.width} px, la dernière ligne reste blanche`, async ({ page }) => {
      await page.setViewportSize(taille);
      await ouvrirSurLaScene(page, '/');
      await laisserPasser(page, 2500);

      await expect(async () => {
        expect(await derniereLigneBlanche(page, bas)).toBeGreaterThan(dernierTiers);
      }).toPass({ timeout: 10_000 });
    });
  }
});
