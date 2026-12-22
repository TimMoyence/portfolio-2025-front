import { expect, test, type Page } from '@playwright/test';
import { contrastesInsuffisants } from '../../../../src/testing/texte/contrastes-insuffisants';
import { NUIT } from '../../../palette/nuit';
import { erreursDe, ouvrir } from '../../ouvrir';
import {
  COUCHE_DE_LA_TETE,
  TOILE_DE_FOND,
  ecranDe,
  image,
  redessiner,
  sansMouvement,
  sommeDOpacite,
  surLaToile,
} from '../toile';

surLaToile();

const retenirLesContextes = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const contextes: { gl: WebGL2RenderingContext; perte: WEBGL_lose_context | null }[] = [];
    Object.assign(window, { contextes });
    const demander = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, ...demande: [string]) {
        const contexte: unknown = Reflect.apply(demander, this, demande);
        if (contexte instanceof WebGL2RenderingContext) {
          contextes.push({ gl: contexte, perte: contexte.getExtension('WEBGL_lose_context') });
        }
        return contexte;
      },
    });
  });

const lireLesContextes = (page: Page) =>
  page.evaluate(() =>
    (Reflect.get(window, 'contextes') as { gl: WebGL2RenderingContext }[]).map(({ gl }) => ({
      dansLeDocument: (gl.canvas as HTMLCanvasElement).isConnected,
      perdu: gl.isContextLost(),
    })),
  );

const agirSurLeContexte = (page: Page, geste: 'loseContext' | 'restoreContext'): Promise<void> =>
  page.evaluate((nom) => {
    const [premier] = Reflect.get(window, 'contextes') as { perte: WEBGL_lose_context | null }[];
    if (premier === undefined) throw new Error('aucun contexte WebGL2');
    premier.perte?.[nom]();
  }, geste);

const cielDeLaTete = (page: Page): Promise<number> =>
  sommeDOpacite(page, COUCHE_DE_LA_TETE, ecranDe(page));

const exigerVide = async (page: Page): Promise<void> => {
  await expect.poll(() => cielDeLaTete(page)).toBe(0);
  expect(await sommeDOpacite(page, TOILE_DE_FOND, ecranDe(page))).toBe(0);
};

const reprendre = async (page: Page): Promise<number> => {
  await agirSurLeContexte(page, 'restoreContext');
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return cielDeLaTete(page);
    })
    .toBeGreaterThan(0);
  return cielDeLaTete(page);
};

test('NUI-4 · le ciel vient d une seule toile WebGL2, hors du document ; perdue, tout se vide ; rendue, il revient', async ({
  page,
}) => {
  const erreurs = erreursDe(page);
  await retenirLesContextes(page);
  await ouvrir(page, '/');
  await page.clock.runFor(300);
  expect(await lireLesContextes(page)).toEqual([{ dansLeDocument: false, perdu: false }]);
  expect(await cielDeLaTete(page)).toBeGreaterThan(0);

  await agirSurLeContexte(page, 'loseContext');
  await exigerVide(page);
  await page.clock.runFor(300);
  await exigerVide(page);

  expect(await reprendre(page)).toBeGreaterThan(0);
  expect(erreurs.filter((erreur) => !/context lost/i.test(erreur))).toEqual([]);
});

test('NUI-4 · trois toiles sur l accueil, toutes décoratives et sans clic', async ({ page }) => {
  await retenirLesContextes(page);
  await ouvrir(page, '/');
  await page.clock.runFor(300);
  const toiles = await page.locator('canvas').evaluateAll((elements) =>
    elements.map((toile) => ({
      role: toile.className,
      cachee: toile.getAttribute('aria-hidden'),
      clic: getComputedStyle(toile).pointerEvents,
    })),
  );

  expect(toiles).toEqual(
    ['asili-field', 'couche-de-nuit', 'couche-de-nuit'].map((role) => ({
      role,
      cachee: 'true',
      clic: 'none',
    })),
  );
  expect(await lireLesContextes(page)).toHaveLength(1);
});

test('NUI-4 · le contexte est libéré quand la coquille disparaît', async ({ page }) => {
  await retenirLesContextes(page);
  await ouvrir(page, '/');
  await page.clock.runFor(300);
  await page.evaluate(() => {
    history.pushState(null, '', '/cours/rejoindre');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.locator(TOILE_DE_FOND)).toHaveCount(0);

  await expect
    .poll(async () => (await lireLesContextes(page)).map(({ perdu }) => perdu))
    .toEqual([true]);
});

test('NUI-4 · WebGL2 refusé : aucune erreur, aucun ciel, le titre et le bouton se lisent sur la nuit', async ({
  page,
}) => {
  const erreurs = erreursDe(page);
  await page.addInitScript(() => {
    const demander = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, ...demande: [string]) {
        return demande[0] === 'webgl2' ? null : (Reflect.apply(demander, this, demande) as unknown);
      },
    });
  });
  await ouvrir(page, '/');
  await page.mouse.move(600, 400);
  await page.clock.runFor(500);
  await exigerVide(page);

  await expect(page.locator('.hero')).toHaveCSS('background-color', NUIT);
  expect(await page.locator('.hero').evaluate(contrastesInsuffisants)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test.describe('sans mouvement', () => {
  sansMouvement();

  test('NUI-4 · « réduire », contexte perdu puis rendu : le ciel revient, immobile', async ({
    page,
  }) => {
    await retenirLesContextes(page);
    await ouvrir(page, '/');
    await redessiner(page);
    await agirSurLeContexte(page, 'loseContext');
    await exigerVide(page);
    expect(await reprendre(page)).toBeGreaterThan(0);

    const rendue = await image(page, COUCHE_DE_LA_TETE);
    await page.clock.runFor(1000);
    expect(await image(page, COUCHE_DE_LA_TETE)).toBe(rendue);
  });
});
