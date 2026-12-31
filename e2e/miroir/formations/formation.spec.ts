import { expect, test, type Page } from '@playwright/test';
import { faireCorriger } from '../../en-vue/faire-corriger';
import { ouvrirLEtape, surChaqueEtape } from '../../formations/etapes/ouvrir-l-etape';
import {
  NIVEAUX_JOUES,
  hypotheseNumero,
  poserLHypothese,
} from '../../formations/repondre-aux-hypotheses';
import { attendreAngular, ouvrirLaFormation } from '../../vitrine/ouvrir';
import { exigerLeNouvelHabillage } from '../comptes/habillage';
import { auxDeuxTailles } from './deux-tailles';
import { ancienVernis } from './vernis';

const SLUG = 'prompt-grand-public';

const progresGarde = (page: Page): Promise<string | null> =>
  page.evaluate((cle) => localStorage.getItem(cle), `fp.progres.${SLUG}`);

const etapeAffichee = (page: Page): Promise<string | null> =>
  page.locator('[data-etape]:not([hidden])').getAttribute('data-etape');

auxDeuxTailles('FOR-1 · les formations', () => {
  for (const slug of Object.keys(NIVEAUX_JOUES)) {
    test(`FOR-1 · ${slug} : titre sur la nuit, étapes sur papier, une réponse corrigée`, async ({
      page,
    }) => {
      await ouvrirLaFormation(page, slug);
      await exigerLeNouvelHabillage(page, page.locator('.partie__nom').first());
      await expect(page.locator('.tete-de-nuit h1')).toBeVisible();
      await poserLHypothese(page, 0, 0);
      await expect(hypotheseNumero(page, 0).locator('.hypothese__issue')).toBeVisible();

      const vernies: string[] = [];
      await surChaqueEtape(page, async () => {
        vernies.push(...(await ancienVernis(page.locator('article.formation'))));
      });
      expect(vernies).toEqual([]);
    });
  }
});

test('FOR-1 · une progression gardée se reprend à la même étape, puis « Tout effacer » la vide', async ({
  page,
}) => {
  await ouvrirLaFormation(page, SLUG);
  await poserLHypothese(page, 1, 0);
  const verdict = await hypotheseNumero(page, 1).locator('.hypothese__issue').textContent();

  await page.goto('/formations');
  await page.goto(`/formations/${SLUG}`);
  await attendreAngular(page);
  await page.getByRole('link', { name: 'Reprendre à l’étape 3' }).click();
  await expect(hypotheseNumero(page, 1).locator('.hypothese__issue')).toHaveText(verdict ?? '');
  expect(await etapeAffichee(page)).toBe('3');

  await ouvrirLEtape(page, await page.locator('[data-etape]').count());
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await expect(page.getByRole('link', { name: 'Commencer' })).toBeVisible();
  expect(await progresGarde(page)).toBeNull();
});

test('FOR-1 · la correction en panne laisse le texte du lecteur dans le champ', async ({
  page,
}) => {
  await faireCorriger(page, 'automatiser-avec-ia', 'indisponible');

  await expect(page.locator('.atelier__echec').first()).not.toBeEmpty();
  await expect(page.locator('#atelier-reponse')).toHaveValue(/^Je garde un message seulement/);
});
