import { expect, test, type Page } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';
import { ouvrirSurLaScene } from '../lieu/scene';

const PRESQUE_BLANC = 185;

const lignesBlanches = async (
  page: Page,
  basDuTitre: number,
): Promise<{ premiere: number; derniere: number }> => {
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
      const blanches: number[] = [];
      for (let y = Math.ceil(vue.height * 0.2); y <= vue.height * bas; y += 1) {
        let blancs = 0;
        for (let x = 0; x < vue.width; x += 1) {
          const i = (y * vue.width + x) * 4;
          if (Math.min(data[i], data[i + 1], data[i + 2]) > seuil) blancs += 1;
        }
        if (blancs > vue.width * 0.03) blanches.push(y / vue.height);
      }
      return { premiere: blanches[0] ?? 1, derniere: blanches.at(-1) ?? 0 };
    },
    { image, seuil: PRESQUE_BLANC, bas: basDuTitre },
  );
};

declare global {
  interface Window {
    imagesDeLaScene: number;
  }
}

const ouvrirEtFiger = async (page: Page, images: number, ecart: number): Promise<void> => {
  await page.addInitScript(
    ({ images, ecart }) => {
      const demander = window.requestAnimationFrame.bind(window);
      let instant = 0;
      window.imagesDeLaScene = 0;
      window.requestAnimationFrame = (jouer) =>
        demander(() => {
          if (window.imagesDeLaScene >= images) return;
          const avant = window.temoinDeLaScene.dessins;
          instant = Math.max(instant + ecart, performance.now());
          jouer(instant);
          if (window.temoinDeLaScene.dessins > avant) window.imagesDeLaScene += 1;
        });
    },
    { images, ecart },
  );
  await ouvrirSurLaScene(page, '/');
  await page.waitForFunction((images) => window.imagesDeLaScene >= images, images, {
    polling: 100,
  });
};

test.describe('QA-6 · le grand titre se lit jusqu’à sa dernière ligne', () => {
  for (const { taille, dernierTiers, bas } of [
    { taille: ORDINATEUR, dernierTiers: 0.6, bas: 0.71 },
    { taille: TELEPHONE, dernierTiers: 0.46, bas: 0.57 },
  ]) {
    test(`QA-6 · à ${taille.width} px, la dernière ligne reste blanche`, async ({ page }) => {
      await page.setViewportSize(taille);
      await ouvrirEtFiger(page, 16, 250);

      expect((await lignesBlanches(page, bas)).derniere).toBeGreaterThan(dernierTiers);
    });
  }

  test('QA-6 · à deux images par seconde, le titre est levé en deux secondes et demie', async ({
    page,
  }) => {
    await page.setViewportSize(ORDINATEUR);
    await ouvrirEtFiger(page, 5, 500);

    expect((await lignesBlanches(page, 0.71)).premiere).toBeLessThan(0.41);
  });
});
