import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from '../ouvrir';
import {
  COUCHE_DE_LA_TETE,
  TOILE_DE_FOND,
  contourApresDefilement,
  contourDeLaPremiereCarteSurvolee,
  defilerDUneImage,
  effacerLesTextes,
  exigerUnPointSurChaque,
  image,
  opaciteAutour,
  opacitesSurChaque,
  placer,
  sansMouvement,
  surLaToile,
} from './toile';

surLaToile();

test.describe('sans mouvement', () => {
  sansMouvement();

  test('CON-05 · CON-07 · chaque étape de la méthode porte un point, et l image reste immobile', async ({
    page,
  }) => {
    await ouvrir(page, '/');
    await placer(page, 'app-asili-method', 100);
    await page.clock.runFor(300);

    await exigerUnPointSurChaque(page, 'app-asili-method >> nth=0 >> .num');
    const avant = await image(page);
    await page.clock.runFor(1000);
    expect(await image(page)).toBe(avant);
  });
});

const etoilesAllumees = (page: Page): Promise<number[]> =>
  page.evaluate((selecteur) => {
    const toile = document.querySelector<HTMLCanvasElement>(selecteur);
    const donnees = toile?.getContext('2d')?.getImageData(0, 0, 700, toile.height).data ?? [];
    const allumees: number[] = [];
    for (let index = 3; index < donnees.length; index += 4) {
      if (donnees[index] > 40) allumees.push(index);
    }
    return allumees;
  }, TOILE_DE_FOND);

const partRestee = async (page: Page, geste: () => Promise<void>): Promise<number> => {
  const avant = await etoilesAllumees(page);
  expect(avant.length).toBeGreaterThan(100);
  await geste();
  await page.clock.runFor(400);
  const apres = new Set(await etoilesAllumees(page));
  return avant.filter((index) => apres.has(index)).length / avant.length;
};

const ouvrirSansTexte = async (page: Page): Promise<void> => {
  await ouvrir(page, '/privacy');
  await page.clock.runFor(300);
  await page.mouse.move(1340, 900);
  await page.clock.runFor(3000);
  await effacerLesTextes(page);
};

const defiler = (page: Page) => (): Promise<void> =>
  page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));

const pointer = (page: Page) => (): Promise<void> => page.mouse.move(900, 20);

test.describe('NUI-1 · sans mouvement', () => {
  sansMouvement();

  test('NUI-1 · « réduire » : ni le défilement ni le pointeur ne bougent le champ d étoiles', async ({
    page,
  }) => {
    await ouvrirSansTexte(page);

    expect(await partRestee(page, defiler(page))).toBe(1);
    expect(await partRestee(page, pointer(page))).toBe(1);
  });
});

test.describe('avec mouvement', () => {
  test('NUI-1 · le champ d étoiles bouge au défilement et au pointeur, bien plus que sa dérive', async ({
    page,
  }) => {
    await ouvrirSansTexte(page);
    const auRepos = await partRestee(page, () => Promise.resolve());
    const auPointeur = await partRestee(page, pointer(page));
    const auDefilement = await partRestee(page, defiler(page));

    expect(auPointeur).toBeLessThan(auRepos * 0.8);
    expect(auDefilement).toBeLessThan(auRepos * 0.8);
  });

  test('NUI-1 · la page défile de 40 px : chaque étape garde son point à l image suivante', async ({
    page,
  }) => {
    await ouvrir(page, '/');
    await placer(page, 'app-asili-method', 200);
    await page.clock.runFor(2000);
    await defilerDUneImage(page, 40);

    const opacites = await opacitesSurChaque(page, 'app-asili-method >> nth=0 >> .num');
    expect(opacites.length).toBeGreaterThan(1);
    expect(Math.min(...opacites)).toBeGreaterThanOrEqual(120);
  });

  test('NUI-1 · la page défile de 20 px sous une carte survolée : ses huit points la suivent', async ({
    page,
  }) => {
    await ouvrir(page, '/');

    expect(await contourApresDefilement(page, 20)).toBe(8);
  });

  test('CON-02 · la constellation dérive d une image à l autre', async ({ page }) => {
    await ouvrir(page, '/');
    const avant = await image(page, COUCHE_DE_LA_TETE);
    await page.clock.runFor(400);
    expect(await image(page, COUCHE_DE_LA_TETE)).not.toBe(avant);
  });

  test('CON-03 · le pointeur est un point du réseau : des traits partent de lui', async ({
    page,
  }) => {
    await ouvrir(page, '/');
    await page.mouse.move(675, 470, { steps: 5 });
    await page.clock.runFor(1500);

    expect(await opaciteAutour(page, COUCHE_DE_LA_TETE, 675, 470, 2)).toBeGreaterThan(0);
  });

  test('CON-05 · une carte survolée porte un contour de 8 points à 12 px de sa boîte', async ({
    page,
  }) => {
    await ouvrir(page, '/');

    expect(await contourDeLaPremiereCarteSurvolee(page)).toBe(8);
  });
});
