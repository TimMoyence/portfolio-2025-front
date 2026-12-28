import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from '../ouvrir';
import {
  COUCHE_DE_LA_TETE,
  TOILE_DE_FOND,
  allerAuxRealisations,
  boiteDeTete,
  cacherLOnglet,
  effacerLesTextes,
  exigerCassiopeeEntiere,
  image,
  lireLaFigure,
  sansMouvement,
  sommeDOpacite,
  surUneToileSansSemis,
} from './toile';

surUneToileSansSemis();

const ouvrirSansTexte = async (page: Page, chemin: string): Promise<void> => {
  await ouvrir(page, chemin);
  await page.clock.runFor(3000);
  await effacerLesTextes(page);
};

const partirVersLesRealisations = async (page: Page, depuis: string, duree: number) => {
  await ouvrirSansTexte(page, depuis);
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await allerAuxRealisations(page);
  await page.clock.runFor(duree);
  await cacherLOnglet(page, true);
  const enChemin = await lireLaFigure(page, COUCHE_DE_LA_TETE, 'Cassiopée');
  await cacherLOnglet(page, false);
  await page.clock.runFor(2500);
  return enChemin;
};

test('NUI-3 · /projets : Cassiopée sur la nuit de la tête, cinq étoiles et quatre traits francs', async ({
  page,
}) => {
  await ouvrirSansTexte(page, '/projets');
  await page.clock.runFor(2000);
  await exigerCassiopeeEntiere(page);
  expect(await sommeDOpacite(page, COUCHE_DE_LA_TETE, boiteDeTete(page))).toBeGreaterThan(0);
});

test('NUI-3 · de Contact à Réalisations, Cassiopée se forme : 50 ms après, rien à pleine opacité ; 2,5 s après, entière', async ({
  page,
}) => {
  const naissante = await partirVersLesRealisations(page, '/contact', 50);

  expect(naissante.etoiles.filter((opacite) => opacite > 130)).toEqual([]);
  expect(naissante.traits.filter((opacite) => opacite > 45)).toEqual([]);
  await exigerCassiopeeEntiere(page);
});

test('CIEL-05 · de /offer à /projets, les étoiles d Orion glissent vers Cassiopée : une image après, elles n y sont pas ; 2,5 s après, entière', async ({
  page,
}) => {
  const { etoiles } = await partirVersLesRealisations(page, '/offer', 17);

  expect(etoiles.filter((opacite) => opacite > 130).length).toBeLessThan(2);
  await exigerCassiopeeEntiere(page);
});

test.describe('sans mouvement', () => {
  sansMouvement();

  test('NUI-3 · avec « réduire », Cassiopée est posée d emblée, entière, sans scintillement', async ({
    page,
  }) => {
    await ouvrirSansTexte(page, '/contact');
    await allerAuxRealisations(page);
    await page.clock.runFor(100);

    await exigerCassiopeeEntiere(page);
    const posee = await image(page, COUCHE_DE_LA_TETE);
    await page.clock.runFor(1000);
    expect(await image(page, COUCHE_DE_LA_TETE)).toBe(posee);
  });

  for (const chemin of ['/contact', '/growth-audit']) {
    test(`NUI-3 · ${chemin} : aucune constellation, sur la nuit comme sur le blanc froid`, async ({
      page,
    }) => {
      const horsDuCoin = { left: 200, top: 200, width: 1100, height: 500 };
      await ouvrir(page, '/projets');
      await page.clock.runFor(200);
      expect(await sommeDOpacite(page, COUCHE_DE_LA_TETE, horsDuCoin)).toBeGreaterThan(0);

      await ouvrir(page, chemin);
      await page.clock.runFor(200);
      expect(await sommeDOpacite(page, COUCHE_DE_LA_TETE, horsDuCoin)).toBe(0);
      await page.evaluate(() => scrollTo({ top: 1000, behavior: 'instant' }));
      await page.clock.runFor(200);
      expect(await sommeDOpacite(page, TOILE_DE_FOND, horsDuCoin)).toBe(0);
    });
  }
});
