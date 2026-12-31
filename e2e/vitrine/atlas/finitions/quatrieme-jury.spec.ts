import { expect } from '@playwright/test';
import { test } from '../../../taille-du-texte/navigateur-regle';
import {
  ORDINATEUR,
  TELEPHONE,
  debordement,
  ouvrir,
  ouvrirALaTaille,
  sansAnimationNiContenu,
} from '../../ouvrir';

sansAnimationNiContenu();

test.describe('JQ-4 · le parcours est une frise reliée', () => {
  test('JQ-4 · sur ordinateur : quatre étoiles reliées, de la plus ancienne à la plus récente, sur toute la largeur', async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/presentation', ORDINATEUR);
    const jalons = await page.locator('.timeline .tl-item').evaluateAll((etapes) =>
      etapes.map((etape) => {
        const { left, top } = etape.getBoundingClientRect();
        return {
          left,
          top,
          annee: etape.querySelector('.tl-year')!.textContent!.trim().slice(0, 4),
        };
      }),
    );

    expect(jalons.map(({ annee }) => annee)).toEqual(['2017', '2023', '2025', '2026']);
    expect(new Set(jalons.map(({ top }) => Math.round(top))).size).toBe(4);
    expect(jalons[3].top).toBe(Math.min(...jalons.map(({ top }) => top)));
    expect(jalons[3].left).toBeGreaterThan(ORDINATEUR.width * 0.6);
    await expect(page.locator('.timeline-traits')).toBeVisible();
  });

  test('JQ-4 · au téléphone : une colonne, sans trait ni débordement', async ({ page }) => {
    await ouvrirALaTaille(page, '/presentation', TELEPHONE);

    await expect(page.locator('.timeline-traits')).toBeHidden();
    expect(await debordement(page)).toBeLessThanOrEqual(0);
  });
});

test('JQ-5 · à propos : les trois terrains sont des lignes pleine largeur, sans carte ni icône', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/presentation', ORDINATEUR);
  const terrains = await page.locator('.skill').evaluateAll((lignes) =>
    lignes.map((ligne) => {
      const { width } = ligne.getBoundingClientRect();
      return { width, icones: ligne.querySelectorAll('svg').length };
    }),
  );

  expect(terrains).toHaveLength(3);
  expect(Math.min(...terrains.map(({ width }) => width))).toBeGreaterThan(1000);
  expect(terrains.every(({ icones }) => icones === 0)).toBe(true);
});

test('JQ-7 · diagnostic : chaque étape dit ce qui s y passe', async ({ page }) => {
  await ouvrir(page, '/growth-audit');
  const phrases = await page
    .getByTestId('etapes-du-diagnostic')
    .locator('[data-phrase]')
    .allTextContents();

  expect(phrases).toHaveLength(3);
  expect(phrases.every((phrase) => phrase.trim().length > 30)).toBe(true);
});
