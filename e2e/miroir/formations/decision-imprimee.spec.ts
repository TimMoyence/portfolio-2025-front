import { expect, test } from '@playwright/test';
import { alphaDe } from '../../../src/testing/rendu/contraste';
import { deciderDeChanger, poserLHypothese } from '../../formations/repondre-aux-hypotheses';
import { ouvrirLaFormation } from '../../vitrine/ouvrir';

test('FOR-5 · une formation imprimée garde le contour de la décision choisie', async ({ page }) => {
  await ouvrirLaFormation(page, 'prompt-grand-public');
  await poserLHypothese(page, 0, 0);
  await deciderDeChanger(page, 0, 'Je change ma façon de faire');
  const choisie = page.locator('.hypothese__decision [aria-pressed="true"]');
  await expect(choisie).toHaveText('Je change ma façon de faire');

  await page.emulateMedia({ media: 'print' });
  await expect
    .poll(async () => alphaDe(await choisie.evaluate((b) => getComputedStyle(b).borderTopColor)))
    .toBe(1);
});
