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

test.describe('JQ-4 · le parcours se lit dans l ordre', () => {
  test('JQ-4 · au téléphone : chaque temps va du plus ancien au plus récent, sans débordement', async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/presentation', TELEPHONE);

    for (const [rang, annees] of [
      [/^2012/, /^2015/, /^2017/],
      [/^2023/, /^2024$/, /^2024–25/, /^2024–26/, /^2025/],
      [/^2023/, /^2025/, /^2026/],
    ].entries()) {
      await expect(page.locator('.temps').nth(rang).locator('.tl-year')).toHaveText(annees);
    }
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
