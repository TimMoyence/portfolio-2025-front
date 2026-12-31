import type { Page } from '@playwright/test';

declare global {
  interface Window {
    decalagesDeLImage: number[];
  }
}

export async function observerLHorizon(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.decalagesDeLImage = [];
    const projections = new WeakSet<WebGLUniformLocation>();
    const gl = WebGL2RenderingContext.prototype;
    const { getUniformLocation, uniformMatrix4fv } = gl;
    gl.getUniformLocation = function (this: WebGL2RenderingContext, ...demande) {
      const place = getUniformLocation.apply(this, demande);
      if (place && demande[1] === 'projectionMatrix') projections.add(place);
      return place;
    };
    gl.uniformMatrix4fv = function (this: WebGL2RenderingContext, place, inverse, matrice) {
      if (place && projections.has(place)) {
        const derniers = window.decalagesDeLImage.slice(-3);
        window.decalagesDeLImage = [...derniers, Array.from(matrice)[9]];
      }
      uniformMatrix4fv.call(this, place, inverse, matrice);
    };
  });
}

export const horizonReleve = (page: Page): Promise<number> =>
  page.evaluate(() => Math.max(0, ...window.decalagesDeLImage.map((part) => -part / 2)));
