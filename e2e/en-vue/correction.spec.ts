import { expect, test, type Locator } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../src/app/core/config/formations/formations-en-ligne';
import { attendreDansLEcran, surChaqueEcran } from './dans-l-ecran';
import { faireCorriger, renvoyerLaReponse } from './faire-corriger';

async function echecEtCorrigeDansLEcran(atelier: Locator): Promise<void> {
  await attendreDansLEcran(atelier.page(), atelier.locator('.atelier__echec'));
  await attendreDansLEcran(atelier.page(), atelier.locator('.atelier__corrige summary'));
}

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
      await echecEtCorrigeDansLEcran(atelier);
    });

    for (const slug of ['prompt-grand-public', 'automatiser-avec-ia']) {
      for (const premiere of ['corrigee', 'ecartes'] as const) {
        test(`${slug}, ${premiere} puis en panne → correction gardée, message d’échec et corrigé dans l’écran`, async ({
          page,
        }) => {
          await faireCorriger(page, slug, premiere);
          const atelier = page.locator('app-atelier').first();
          const criteres = atelier.locator('.avis__critere');
          await expect(criteres.first()).toBeVisible();
          const nombre = await criteres.count();

          await renvoyerLaReponse(page, 'indisponible');

          await expect(atelier.locator('.atelier__echec')).not.toBeEmpty();
          await expect(criteres).toHaveCount(nombre);
          await echecEtCorrigeDansLEcran(atelier);
        });
      }
    }
  });
});
