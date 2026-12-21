import { expect, test } from '@playwright/test';
import { faireCorriger } from './faire-corriger';

test.describe('COL-3 · l’atelier à refaire a la largeur du premier atelier', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  test('automatiser-avec-ia corrigé → le refaire ouvert en deux colonnes sur toute la largeur', async ({
    page,
  }) => {
    await faireCorriger(page, 'automatiser-avec-ia', 'corrigee');
    const refaire = page.locator('app-atelier').nth(1);
    await expect(refaire).toBeVisible();

    const largeurs = await page
      .locator('app-atelier')
      .evaluateAll((ateliers) => ateliers.map((atelier) => atelier.getBoundingClientRect().width));
    const consigne = await refaire
      .locator('.atelier__consigne')
      .evaluate((element) => element.getBoundingClientRect().right);
    const saisie = await refaire
      .locator('textarea')
      .evaluate((element) => element.getBoundingClientRect().left);

    expect(largeurs[1]).toBe(largeurs[0]);
    expect(consigne).toBeLessThanOrEqual(saisie);
  });
});
