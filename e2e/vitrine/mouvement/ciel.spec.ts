import { expect, test, type Page } from '@playwright/test';
import { ANNEAU } from '../../../src/app/shared/components/cadre/constellation/ciel/figures';
import { ouvrir } from '../ouvrir';
import {
  COUCHE_DE_LA_TETE,
  boiteDeTete,
  ecranDe,
  exigerCassiopeeEntiere,
  lireLaFigure,
  redimensionnerLEcran,
  sansMouvement,
  sommeDOpacite,
  surUneToileSansSemis,
} from './toile';

const ECRAN_PLUS_ETROIT = { width: 1100, height: 800 };

surUneToileSansSemis();
sansMouvement();

const ouvrirLesRealisations = async (page: Page, duree: number): Promise<void> => {
  await ouvrir(page, '/projets');
  await page.clock.runFor(duree);
};

test('CIEL-07 · /contact : les points sont dessinés, aucune figure du ciel', async ({ page }) => {
  await ouvrir(page, '/contact');
  await page.clock.runFor(200);

  expect(await sommeDOpacite(page, COUCHE_DE_LA_TETE, ecranDe(page))).toBeGreaterThan(0);
  for (const { nom } of ANNEAU) {
    const { etoiles } = await lireLaFigure(page, COUCHE_DE_LA_TETE, nom);
    expect(Math.max(...etoiles), nom).toBe(0);
  }
});

test('CIEL-07 · un redimensionnement garde la figure de la tête, réajustée à la nouvelle boîte', async ({
  page,
}) => {
  await ouvrirLesRealisations(page, 200);
  await redimensionnerLEcran(page, ECRAN_PLUS_ETROIT);
  await page.clock.runFor(200);

  await exigerCassiopeeEntiere(page);
  expect(page.viewportSize()).toEqual(ECRAN_PLUS_ETROIT);
});

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`CAL-3 · /projets de 1350 à 1023 puis 1024 px (${reducedMotion}) : Cassiopée, aucune figure, Cassiopée`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await ouvrirLesRealisations(page, 3000);
    await exigerCassiopeeEntiere(page);

    await redimensionnerLEcran(page, { width: 1023, height: 900 });
    await page.clock.runFor(3000);
    const { etoiles } = await lireLaFigure(page, COUCHE_DE_LA_TETE, 'Cassiopée');
    expect(Math.max(...etoiles)).toBe(0);

    await redimensionnerLEcran(page, { width: 1024, height: 900 });
    await page.clock.runFor(3000);
    await exigerCassiopeeEntiere(page);
  });
}

test.describe('CIEL-07 · avec mouvement', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('CIEL-07 · avec mouvement, 1350×940 → 1100×800 : Cassiopée entière dans la nouvelle boîte à l image suivante', async ({
    page,
  }) => {
    await ouvrirLesRealisations(page, 3000);
    await redimensionnerLEcran(page, ECRAN_PLUS_ETROIT);
    await page.clock.runFor(17);

    await exigerCassiopeeEntiere(page);
    expect(page.viewportSize()).toEqual(ECRAN_PLUS_ETROIT);
  });

  test('CIEL-07 · avec mouvement, la page défile de 40 px : Cassiopée la suit à l image suivante', async ({
    page,
  }) => {
    await ouvrirLesRealisations(page, 3000);
    await page.evaluate(() => scrollTo({ top: 40, behavior: 'instant' }));
    await page.clock.runFor(17);

    await exigerCassiopeeEntiere(page, boiteDeTete(page, 40));
    expect(await page.evaluate(() => scrollY)).toBe(40);
  });
});
