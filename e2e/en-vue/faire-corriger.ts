import { expect, type Page } from '@playwright/test';
import {
  zCorrectionIndisponibleDto,
  zCorrectionRendueDto,
  zEpreuveResponseDto,
} from '../../contrat/zod.gen';
import { AVIS_RENDU } from '../../src/testing/factories/formations/atelier.factory';
import { intercepterApi, servirJson, servirSansContenu } from '../fixtures';
import { attendreAngular } from '../vitrine/ouvrir';
import { suivreVersLAtelier } from '../formations/etapes/ouvrir-l-etape';
import { poserAuBasDeLEcran } from './dans-l-ecran';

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

async function envoyer(page: Page): Promise<void> {
  const bouton = page.getByRole('button', { name: 'Faire corriger ma réponse' }).first();
  await poserAuBasDeLEcran(page, bouton);
  await bouton.click();
}

export async function renvoyerLaReponse(page: Page, issue: Issue): Promise<void> {
  await servirLaCorrection(page, issue);
  await envoyer(page);
}

export async function faireCorriger(page: Page, slug: string, issue: Issue): Promise<void> {
  await servirLaCorrection(page, issue);
  await page.goto(`/formations/${slug}`);
  await attendreAngular(page);
  await expect(page.locator('.cookie-banner')).toBeVisible();
  await suivreVersLAtelier(page);
  await page.locator('#atelier-reponse').fill(REPONSE);
  await envoyer(page);
}
