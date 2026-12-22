import { expect, test } from '@playwright/test';
import { erreursDe, ouvrir } from '../ouvrir';
import {
  COUCHE_DE_LA_TETE,
  TOILE_DE_FOND,
  contourDeLaPremiereCarteSurvolee,
  image,
  passerEnMouvementReduit,
  sansMouvement,
  surLaToile,
} from './toile';

surLaToile();

test.describe('écran sans survol', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('CON-05 · une carte pointée sur un écran sans survol ne reçoit aucun contour', async ({
    page,
  }) => {
    await ouvrir(page, '/');
    expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);

    expect(await contourDeLaPremiereCarteSurvolee(page)).toBeLessThan(8);
  });
});

test('CON-06 · un navigateur qui refuse le dessin 2D ne lève aucune erreur', async ({ page }) => {
  const erreurs = erreursDe(page);
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null });
  });

  await ouvrir(page, '/');
  await page.locator('.cta').first().scrollIntoViewIfNeeded();
  await page.clock.runFor(500);
  await page.mouse.move(600, 400);
  await page.clock.runFor(200);

  expect(erreurs).toEqual([]);
});

test('NUI-4 · un cadre de taille nulle : aucune erreur, et le ciel revient quand il reprend une taille', async ({
  page,
}) => {
  const erreurs = erreursDe(page);
  await ouvrir(page, '/privacy');
  await page.evaluate(() => {
    const cadre = document.createElement('iframe');
    cadre.id = 'cadre';
    cadre.src = '/terms';
    cadre.style.cssText = 'position: fixed; inset: 0 auto auto 0; border: 0; width: 0; height: 0';
    document.body.append(cadre);
  });
  const toile = page.frameLocator('#cadre').locator(TOILE_DE_FOND);
  await expect(toile).toHaveCount(1);
  await page.clock.runFor(500);
  expect(erreurs).toEqual([]);

  await page.locator('#cadre').evaluate((cadre) => {
    cadre.style.width = '800px';
    cadre.style.height = '600px';
  });
  await expect
    .poll(async () => {
      await page.clock.runFor(100);
      return toile.evaluate((element: HTMLCanvasElement) => {
        const donnees = element.getContext('2d')?.getImageData(400, 300, 400, 300).data ?? [];
        return donnees.some((valeur) => valeur > 0);
      });
    })
    .toBe(true);
  expect(erreurs).toEqual([]);
});

test('CON-07 · passer à « réduire » en cours de visite fige l image', async ({ page }) => {
  await ouvrir(page, '/');
  await page.clock.runFor(300);
  await passerEnMouvementReduit(page);
  await page.clock.runFor(100);

  const figee = await image(page, COUCHE_DE_LA_TETE);
  await page.clock.runFor(1000);
  expect(await image(page, COUCHE_DE_LA_TETE)).toBe(figee);
});

test.describe('sans mouvement', () => {
  sansMouvement();

  test('CON-01 · une navigation client garde les mêmes points : aucun nouveau tirage', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const tirer = crypto.getRandomValues.bind(crypto);
      let tirages = 0;
      Object.defineProperty(crypto, 'getRandomValues', {
        value: <T extends ArrayBufferView>(tableau: T): T => {
          tirages += 1;
          return tirer(tableau as unknown as Uint32Array) as unknown as T;
        },
      });
      Object.defineProperty(window, 'tirages', { get: () => tirages });
    });
    const tirages = () => page.evaluate(() => Number(Reflect.get(window, 'tirages')));

    await ouvrir(page, '/');
    await page.clock.runFor(300);
    const avant = await tirages();
    expect(avant).toBeGreaterThan(0);

    await page.locator('a[href="/offer"]').first().click();
    await expect(page).toHaveURL(/\/offer$/);
    await page.clock.runFor(300);
    expect(await tirages()).toBe(avant);
  });
});
