import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from '../ouvrir';
import {
  COUCHE_DE_LA_TETE,
  TOILE_DE_FOND,
  cacherLOnglet,
  effacerLesTextes,
  exigerPerseeEntiere,
  image,
  lireLaFigure,
  placerLeProbleme,
  redimensionnerLEcran,
  sansMouvement,
  sommeDOpacite,
  surUneToileSansSemis,
} from './toile';

surUneToileSansSemis();

const ouvrirLAccueilSansTexte = async (page: Page): Promise<void> => {
  await ouvrir(page, '/');
  await page.clock.runFor(3000);
  await effacerLesTextes(page);
};

test('NUI-3 · accueil : Cassiopée sur la nuit de la tête, cinq étoiles et quatre traits plus francs qu avant', async ({
  page,
}) => {
  await ouvrirLAccueilSansTexte(page);
  await page.clock.runFor(2000);
  const { etoiles, traits } = await lireLaFigure(page, COUCHE_DE_LA_TETE, 'Cassiopée');

  expect(etoiles).toHaveLength(5);
  expect(Math.min(...etoiles)).toBeGreaterThan(180);
  expect(traits).toHaveLength(4);
  expect(Math.min(...traits)).toBeGreaterThan(0.33 * 255);
  expect(Math.max(...traits)).toBeLessThanOrEqual(0.5 * 255 + 2);
});

test('NUI-3 · du héros au problème, Persée se forme : 50 ms après, rien à pleine opacité ; 2,5 s après, entière', async ({
  page,
}) => {
  await ouvrirLAccueilSansTexte(page);
  await placerLeProbleme(page);

  await page.clock.runFor(50);
  await cacherLOnglet(page, true);
  const naissante = await lireLaFigure(page, TOILE_DE_FOND, 'Persée');
  expect(naissante.etoiles.filter((opacite) => opacite > 130)).toEqual([]);
  expect(naissante.traits.filter((opacite) => opacite > 45)).toEqual([]);

  await cacherLOnglet(page, false);
  await page.clock.runFor(2500);
  await exigerPerseeEntiere(page);
});

test('NUI-3 · l accueil passé de 1350×940 à 412×823 : Cassiopée entière dans la nouvelle boîte à l image suivante', async ({
  page,
}) => {
  await ouvrirLAccueilSansTexte(page);
  await redimensionnerLEcran(page, { width: 412, height: 823 });
  await page.clock.runFor(17);

  const { etoiles } = await lireLaFigure(page, COUCHE_DE_LA_TETE, 'Cassiopée');
  expect(Math.min(...etoiles)).toBeGreaterThan(180);
});

test.describe('sans mouvement', () => {
  sansMouvement();

  test('NUI-3 · avec « réduire », Persée est posée d emblée, entière, sans scintillement', async ({
    page,
  }) => {
    await ouvrir(page, '/');
    await page.clock.runFor(200);
    await effacerLesTextes(page);
    await placerLeProbleme(page);
    await page.clock.runFor(100);

    await exigerPerseeEntiere(page);
    const posee = await image(page);
    await page.clock.runFor(1000);
    expect(await image(page)).toBe(posee);
  });

  for (const chemin of ['/contact', '/growth-audit']) {
    test(`NUI-3 · ${chemin} : aucune constellation, sur la nuit comme sur le blanc froid`, async ({
      page,
    }) => {
      const horsDuCoin = { left: 200, top: 200, width: 1100, height: 500 };
      await ouvrir(page, '/');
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
