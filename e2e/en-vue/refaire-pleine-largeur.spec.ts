import { expect, test, type Locator } from '@playwright/test';
import { ouvrirLEtape } from '../formations/etapes/ouvrir-l-etape';
import { faireCorriger } from './faire-corriger';

test.describe('COL-3 · l’atelier à refaire a la largeur du premier atelier', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  test('automatiser-avec-ia corrigé → le refaire ouvert en deux colonnes sur toute la largeur', async ({
    page,
  }) => {
    await faireCorriger(page, 'automatiser-avec-ia', 'corrigee');
    const refaire = page.locator('app-atelier').nth(1);
    await expect(refaire).toBeAttached();
    const largeurDe = async (atelier: Locator): Promise<number | undefined> =>
      (await atelier.boundingBox())?.width;
    const largeurDuPremier = await largeurDe(page.locator('app-atelier').first());
    await ouvrirLEtape(page, 5);
    const consigne = await refaire
      .locator('.atelier__consigne')
      .evaluate((element) => element.getBoundingClientRect().right);
    const saisie = await refaire
      .locator('textarea')
      .evaluate((element) => element.getBoundingClientRect().left);

    expect(largeurDuPremier).toBeGreaterThan(0);
    expect(await largeurDe(refaire)).toBe(largeurDuPremier);
    expect(consigne).toBeLessThanOrEqual(saisie);
  });
});
