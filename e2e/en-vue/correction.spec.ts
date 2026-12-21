import { expect, test } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../src/app/core/config/formations/formations-en-ligne';
import { attendreDansLEcran, surChaqueEcran } from './dans-l-ecran';
import { faireCorriger } from './faire-corriger';

test.describe('VUE-2 · la correction vient dans l’écran', () => {
  surChaqueEcran(() => {
    for (const { slug } of FORMATIONS_EN_LIGNE) {
      test(`${slug} corrigé → son premier critère entier dans l’écran`, async ({ page }) => {
        await faireCorriger(page, slug, 'corrigee');
        const critere = page.locator('app-atelier').first().locator('.avis__critere').first();

        await expect(critere).toBeVisible();
        await attendreDansLEcran(page, critere);
      });
    }

    test('deux passages écartés avant la liste → le premier critère reste dans l’écran', async ({
      page,
    }) => {
      await faireCorriger(page, 'automatiser-avec-ia', 'ecartes');

      await expect(page.locator('.avis__ecarte')).toHaveCount(2);
      await attendreDansLEcran(page, page.locator('.avis__critere').first());
    });

    test('correction en panne → le message d’échec et le corrigé ouvert dans l’écran', async ({
      page,
    }) => {
      await faireCorriger(page, 'automatiser-avec-ia', 'indisponible');
      const atelier = page.locator('app-atelier').first();

      await expect(atelier.locator('.atelier__echec')).not.toBeEmpty();
      await expect(atelier.locator('.atelier__corrige')).toHaveJSProperty('open', true);
      await attendreDansLEcran(page, atelier.locator('.atelier__echec'));
      await attendreDansLEcran(page, atelier.locator('.atelier__corrige summary'));
    });
  });
});
