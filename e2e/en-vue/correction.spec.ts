import { expect, test, type Page } from '@playwright/test';
import {
  zCorrectionIndisponibleDto,
  zCorrectionRendueDto,
  zEpreuveResponseDto,
} from '../../contrat/zod.gen';
import { FORMATIONS_EN_LIGNE } from '../../src/app/core/config/formations/formations-en-ligne';
import { AVIS_RENDU } from '../../src/testing/factories/formations/atelier.factory';
import { intercepterApi, servirJson, servirSansContenu } from '../fixtures';
import { attendreAngular } from '../vitrine/ouvrir';
import { attendreDansLEcran, poserAuBasDeLEcran, surChaqueEcran } from './dans-l-ecran';

const REPONSE =
  'Je garde un message seulement s’il porte un lien et une date de moins de 48 heures. J’écarte les publicités.';

type Issue = 'corrigee' | 'ecartes' | 'indisponible';

async function servirLaCorrection(page: Page, issue: Issue): Promise<void> {
  await intercepterApi(page, async (route, chemin) => {
    if (chemin.endsWith('/epreuve')) {
      await servirJson(route, zEpreuveResponseDto, { jeton: 'jeton', difficulte: 1 });
    } else if (chemin.endsWith('/corrections') && issue === 'indisponible') {
      await servirJson(route, zCorrectionIndisponibleDto, { statut: 'indisponible' });
    } else if (chemin.endsWith('/corrections')) {
      await servirJson(route, zCorrectionRendueDto, {
        ...AVIS_RENDU,
        passagesEcartes: issue === 'ecartes' ? ['un premier passage', 'un second passage'] : [],
      });
    } else {
      await servirSansContenu(route);
    }
  });
}

async function faireCorriger(page: Page, slug: string, issue: Issue): Promise<void> {
  await servirLaCorrection(page, issue);
  await page.goto(`/formations/${slug}`);
  await attendreAngular(page);
  await expect(page.locator('.cookie-banner')).toBeVisible();
  await page.locator('#atelier-reponse').fill(REPONSE);
  const bouton = page.getByRole('button', { name: 'Faire corriger ma réponse' });
  await poserAuBasDeLEcran(page, bouton);
  await bouton.click();
}

test.describe('VUE-2 · la correction vient dans l’écran', () => {
  surChaqueEcran(() => {
    for (const { slug } of FORMATIONS_EN_LIGNE) {
      test(`${slug} corrigé → son premier critère entier dans l’écran`, async ({ page }) => {
        await faireCorriger(page, slug, 'corrigee');

        await attendreDansLEcran(page, page.locator('.avis__critere').first());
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
