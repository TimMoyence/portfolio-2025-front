import { expect, test, type Page } from '@playwright/test';
import {
  COUCHE_DE_LA_TETE,
  boiteDeTete,
  compterLesMarques,
  distanceAuxTextes,
  figureDuCiel,
  lireLaFigure,
  marquesDessinees,
  placer,
  preparerLaToile,
  sansMouvement,
  type Cadre,
} from '../../mouvement/toile';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { ouvrir } from '../../ouvrir';

const MOTS_DE_LA_TETE = '.hero :is(h1 span, .kicker, .lead, .k, .v)';

const motsDeLaTete = (page: Page): Promise<Cadre[]> =>
  page.locator(MOTS_DE_LA_TETE).evaluateAll((mots) =>
    mots.flatMap((mot) => {
      const etendue = document.createRange();
      etendue.selectNodeContents(mot);
      return [...etendue.getClientRects()].map(({ left, top, width, height }) => ({
        left,
        top,
        width,
        height,
      }));
    }),
  );

async function figureEnTete(page: Page, nom: string) {
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(async () => {
      await page.clock.runFor(300);
      return (await marquesDessinees(page)).length;
    })
    .toBeGreaterThan(0);
  let etoiles: number[] = [];
  await expect
    .poll(async () => {
      await page.clock.runFor(300);
      ({ etoiles } = await lireLaFigure(page, COUCHE_DE_LA_TETE, nom));
      return Math.min(...etoiles);
    })
    .toBeGreaterThan(-1);
  const mots = await motsDeLaTete(page);
  const ecarts = figureDuCiel(nom, boiteDeTete(page)).sommets.map((etoile) =>
    distanceAuxTextes(etoile, mots),
  );
  return { opacite: Math.min(...etoiles), ecart: Math.min(...ecarts) };
}

test.use({ deviceScaleFactor: 1 });
sansMouvement();

test.beforeEach(async ({ page }) => {
  await compterLesMarques(page);
  await preparerLaToile(page);
});

test.describe('CAL-3 · une figure, à droite du titre', () => {
  for (const [chemin, nom] of [
    ['/offer', 'Orion'],
    ['/projets', 'Cassiopée'],
    ['/presentation', 'Lyre'],
    ['/articles', 'Cygne'],
  ]) {
    for (const [width, height] of [
      [1024, 600],
      [1024, 768],
      [1024, 1366],
      [1280, 800],
      [1440, 900],
    ]) {
      for (const langue of ['français', 'anglais']) {
        test(`CAL-3 · ${chemin} à ${width} × ${height}, en ${langue} : ${nom}, entière, hors des mots`, async ({
          page,
        }) => {
          const anglaise = langue === 'anglais';
          if (anglaise) exigerLaPorteSsr({ anglaise });
          await page.setViewportSize({ width, height });
          await ouvrir(page, anglaise ? `${baseAnglaise}/en${chemin}` : chemin);
          const { opacite, ecart } = await figureEnTete(page, nom);

          expect(opacite).toBeGreaterThan(130);
          expect(ecart).toBeGreaterThan(8);
        });
      }
    }

    test(`CAL-3 · ${chemin} : ${nom} défile avec la tête, aucune autre ne la remplace`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await ouvrir(page, chemin);
      await page.clock.runFor(300);
      const enTete = (await marquesDessinees(page)).at(-1);
      await page.evaluate(() => scrollTo({ top: 60, behavior: 'instant' }));
      await page.clock.runFor(300);
      const { etoiles } = await lireLaFigure(page, COUCHE_DE_LA_TETE, nom, boiteDeTete(page, 60));
      await placer(page, 'footer', 0);
      await page.clock.runFor(300);

      expect(Math.min(...etoiles)).toBeGreaterThan(130);
      expect((await marquesDessinees(page)).at(-1)).toBe(enTete);
    });
  }

  test('CAL-3 · /projets à 390 px : autant de marques que sur Contact, donc aucune figure', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await ouvrir(page, '/contact');
    await page.clock.runFor(300);
    const sansFigure = (await marquesDessinees(page)).at(-1);
    await ouvrir(page, '/projets');
    await page.clock.runFor(300);

    expect(sansFigure).toBeGreaterThan(0);
    expect((await marquesDessinees(page)).at(-1)).toBe(sansFigure);
  });
});
