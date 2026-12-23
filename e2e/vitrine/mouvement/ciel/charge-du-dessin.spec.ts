import { expect, test, type Page } from '@playwright/test';
import { ouvrir, sansContenu } from '../../ouvrir';
import {
  COUCHE_DE_LA_BANDE,
  COUCHE_DE_LA_TETE,
  TOILE_DE_FOND,
  afficherLaBarreDAdresse,
  cacherLOnglet,
  exigerPerseeEntiere,
  image,
  placer,
  placerLeProbleme,
  preparerLaToile,
  semer,
} from '../toile';

const ETOILES_AU_PLUS = 620;
const POINTS_DU_RESEAU = 80;
const RESEAU_SUPERPOSE = POINTS_DU_RESEAU + (POINTS_DU_RESEAU * (POINTS_DU_RESEAU - 1)) / 2;

const tailleDe = (page: Page, selecteur: string) =>
  page
    .locator(selecteur)
    .evaluate((toile) => [(toile as HTMLCanvasElement).width, (toile as HTMLCanvasElement).height]);

const compterLesDessins = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const dessins: number[] = [];
    Object.assign(window, { dessins });
    const dessiner = WebGL2RenderingContext.prototype.drawArraysInstanced;
    Object.defineProperty(WebGL2RenderingContext.prototype, 'drawArraysInstanced', {
      value(this: WebGL2RenderingContext, ...appel: [number, number, number, number]) {
        dessins.push(appel[3]);
        return dessiner.apply(this, appel);
      },
    });
  });

const dessins = (page: Page): Promise<number[]> =>
  page.evaluate(() => [...(Reflect.get(window, 'dessins') as number[])]);

const ouvrirLAccueil = async (page: Page): Promise<void> => {
  await preparerLaToile(page);
  await ouvrir(page, '/');
  await page.clock.runFor(500);
};

const ralentirLeDessin = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const dessiner = CanvasRenderingContext2D.prototype.drawImage;
    Object.defineProperty(CanvasRenderingContext2D.prototype, 'drawImage', {
      value(this: CanvasRenderingContext2D, ...appel: unknown[]) {
        const fin = performance.now() + 40;
        while (performance.now() < fin);
        Reflect.apply(dessiner, this, appel);
      },
    });
  });
};

test.beforeEach(async ({ page }) => {
  await compterLesDessins(page);
});

test('NUI-5 · une machine qui dessine lentement garde du temps libre, et le ciel continue', async ({
  page,
}) => {
  await ralentirLeDessin(page);
  await ouvrir(page, '/');
  const partLibre = await page.evaluate(
    () =>
      new Promise<number>((lire) => {
        const debut = performance.now();
        let libres = 0;
        const compter = (delai: IdleDeadline): void => {
          libres += delai.timeRemaining() > 0 ? 1 : 0;
          if (performance.now() - debut < 2000) requestIdleCallback(compter, { timeout: 500 });
          else lire(libres);
        };
        requestIdleCallback(compter, { timeout: 500 });
      }),
  );
  const avant = (await dessins(page)).length;

  expect(partLibre).toBeGreaterThan(10);
  await expect.poll(async () => (await dessins(page)).length).toBeGreaterThan(avant);
});

test.describe('machine lente, écran 1350×940', () => {
  test.use({ viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 });

  test('NUI-3 · NUI-5 · le ciel saute des images sans prendre de retard : Persée est entière 2,5 s après', async ({
    page,
  }) => {
    await sansContenu(page);
    await semer(page, 0);
    await ralentirLeDessin(page);
    await ouvrir(page, '/');
    await page.addStyleTag({ content: 'body * { visibility: hidden !important; }' });
    await placerLeProbleme(page);
    await page.evaluate(() => new Promise<void>((fin) => setTimeout(() => fin(), 2500)));
    await cacherLOnglet(page, true);

    expect((await dessins(page)).length).toBeLessThan(100);
    await exigerPerseeEntiere(page);
  });
});

test('NUI-5 · barre d adresse affichée : la bande sous l écran visible garde sa couche d origine', async ({
  page,
}) => {
  await afficherLaBarreDAdresse(page);
  await ouvrirLAccueil(page);
  await placer(page, '.cta', 750);
  await page.clock.runFor(500);
  expect(await tailleDe(page, COUCHE_DE_LA_BANDE)).toEqual([300, 150]);

  await placer(page, '.cta', 600);
  await page.clock.runFor(500);
  expect(await tailleDe(page, COUCHE_DE_LA_BANDE)).not.toEqual([300, 150]);
});

test.describe('téléphone à densité 3', () => {
  test.use({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 3 });

  test('NUI-5 · les toiles s arrêtent à la densité 2', async ({ page }) => {
    await ouvrirLAccueil(page);

    expect(await tailleDe(page, TOILE_DE_FOND)).toEqual([750, 1624]);
    expect((await tailleDe(page, COUCHE_DE_LA_TETE))[0]).toBe(750);
    expect((await dessins(page)).length).toBeGreaterThan(0);
  });
});

test.describe('écran 1920×1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });

  test('NUI-5 · 620 étoiles au plus, dessinées avec le réseau en un seul appel par fond', async ({
    page,
  }) => {
    await preparerLaToile(page, 0);
    await ouvrir(page, '/contact');
    await page.clock.runFor(100);
    const scenes = (await dessins(page)).filter((marques) => marques >= ETOILES_AU_PLUS);

    expect(scenes.length).toBeGreaterThan(0);
    expect(new Set(scenes)).toEqual(new Set([ETOILES_AU_PLUS + RESEAU_SUPERPOSE]));
  });

  test('NUI-5 · onglet caché : plus aucun dessin, image inchangée ; au retour, il reprend', async ({
    page,
  }) => {
    await ouvrirLAccueil(page);
    await cacherLOnglet(page, true);
    const avant = await dessins(page);
    const cachee = await image(page, COUCHE_DE_LA_TETE);
    expect(avant.length).toBeGreaterThan(0);

    await page.clock.runFor(1000);
    expect(await dessins(page)).toEqual(avant);
    expect(await image(page, COUCHE_DE_LA_TETE)).toBe(cachee);

    await cacherLOnglet(page, false);
    await page.clock.runFor(400);
    expect(await image(page, COUCHE_DE_LA_TETE)).not.toBe(cachee);
  });

  test('NUI-5 · bande d appel hors de l écran : sa couche garde sa taille d origine ; à l écran, elle prend celle de la bande', async ({
    page,
  }) => {
    await ouvrirLAccueil(page);
    expect((await dessins(page)).length).toBeGreaterThan(0);
    expect(await tailleDe(page, COUCHE_DE_LA_BANDE)).toEqual([300, 150]);

    await placer(page, '.cta', 100);
    await page.clock.runFor(300);
    const bande = await page.locator('.cta').boundingBox();
    expect((await tailleDe(page, COUCHE_DE_LA_BANDE))[0]).toBe(Math.round(bande?.width ?? 0));
  });
});
