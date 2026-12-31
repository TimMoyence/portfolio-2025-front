import { expect, test, type Page } from '@playwright/test';
import { ORDINATEUR, sansContenu } from '../../vitrine/ouvrir';
import { attendreLaScene, observerLaScene } from './scene';

declare global {
  interface Window {
    lumieres: number[];
  }
}

const releverLesImages = (page: Page): Promise<void> =>
  page.locator('canvas').evaluate((element) => {
    const toile = element as HTMLCanvasElement;
    const pinceau = new OffscreenCanvas(16, 16).getContext(
      '2d',
    ) as OffscreenCanvasRenderingContext2D;
    window.lumieres = [];
    let premiere = true;
    new ResizeObserver(() => {
      if (premiere) {
        premiere = false;
        return;
      }
      pinceau.clearRect(0, 0, 16, 16);
      pinceau.drawImage(toile, 0, 0, 16, 16);
      const { data } = pinceau.getImageData(0, 0, 16, 16);
      window.lumieres.push(data.reduce((somme, canal) => somme + canal, 0));
    }).observe(toile);
  });

test.describe('LIEU-11 · la fenêtre change de taille sans que la scène clignote', () => {
  test.slow();
  test.use({ viewport: ORDINATEUR });

  test('LIEU-11 · trois largeurs de suite : jamais une image vide', async ({ page }) => {
    await sansContenu(page);
    await observerLaScene(page);
    await page.goto('/projets');
    await attendreLaScene(page);
    await releverLesImages(page);

    for (const [rang, width] of [980, 960, 940].entries()) {
      await page.setViewportSize({ width, height: ORDINATEUR.height });
      await expect.poll(() => page.evaluate(() => window.lumieres.length)).toBeGreaterThan(rang);
    }

    expect(Math.min(...(await page.evaluate(() => window.lumieres)))).toBeGreaterThan(0);
  });
});
