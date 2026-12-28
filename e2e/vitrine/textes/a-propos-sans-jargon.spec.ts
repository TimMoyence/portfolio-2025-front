import { expect, test } from '@playwright/test';
import { motsTrouves } from '../../../src/testing/texte/mots-entiers';
import { baseAnglaise, baseSsr, exigerLaPorteSsr } from '../../porte-ssr';
import { ouvrir, sansContenu } from '../ouvrir';

const JARGON = [
  'full-stack',
  'remote',
  'SaaS',
  'multi-apps',
  'multi-app',
  'RGPD',
  'GDPR',
  'agent',
  'agents',
  'adversariale',
  'adversarial',
  'architecture',
  'solopreneurs',
  'ingénierie',
  'engineering',
  'revue croisée',
  'cross-review',
  'leadership',
];

test.describe('APR-1 · À propos parle à un artisan', () => {
  exigerLaPorteSsr({ anglaise: true });

  for (const [langue, adresse] of [
    ['fr', `${baseSsr}/fr/presentation`],
    ['en', `${baseAnglaise}/en/presentation`],
  ]) {
    test(`APR-1 · aucun mot de métier informatique (${langue})`, async ({ page }) => {
      await sansContenu(page);
      await ouvrir(page, adresse);

      expect(motsTrouves(await page.locator('main').innerText(), JARGON)).toEqual([]);
    });
  }
});
