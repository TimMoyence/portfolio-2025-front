import { expect, type Page, test } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../src/app/core/config/formations/formations-en-ligne';
import { baseAnglaise, baseSsr, exigerLaPorteSsr } from '../porte-ssr';
import { TELEPHONE } from '../vitrine/ouvrir';

const DIX_ECRANS = 10 * TELEPHONE.height;
const FORMULES = /\^|_|e\^\(kx\)|P_B\(A\)/;

const ouvrir = async (page: Page, adresse: string): Promise<void> => {
  await page.setViewportSize(TELEPHONE);
  await page.goto(adresse, { waitUntil: 'networkidle' });
  await expect(page.locator('app-formations-list:not([ngh])')).toHaveCount(1);
};

const cherchable = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();

test.describe('CTG-2 · un catalogue qui se parcourt', () => {
  exigerLaPorteSsr({ anglaise: true });

  test('/fr/formations au téléphone → dix écrans au plus', async ({ page }) => {
    await ouvrir(page, `${baseSsr}/fr/formations`);

    const hauteur = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(hauteur).toBeLessThanOrEqual(DIX_ECRANS);
  });

  test.describe('sans script', () => {
    test.use({ javaScriptEnabled: false });

    test('page servie → « Commencer » sur chaque formation gratuite', async ({ page }) => {
      await page.goto(`${baseSsr}/fr/formations`);

      const actions = await page.locator('.formation:not(.formation--live) a').allTextContents();
      expect(actions.map((action) => action.trim())).toEqual(
        FORMATIONS_EN_LIGNE.map(() => 'Commencer'),
      );
    });
  });

  for (const [langue, adresse] of [
    ['fr', `${baseSsr}/fr/formations`],
    ['en', `${baseAnglaise}/en/formations`],
  ] as const) {
    test(`${langue} → une carte gratuite tient en une phrase`, async ({ page }) => {
      await ouvrir(page, adresse);

      const phrases = await page
        .locator('.formation:not(.formation--live) > p:not(.f-ligne)')
        .allTextContents();
      expect(phrases).toHaveLength(FORMATIONS_EN_LIGNE.length);
      expect(phrases.filter((phrase) => !/^[^.!?]+\.$/u.test(phrase.trim()))).toEqual([]);
    });

    test(`${langue} → aucune carte n’écrit une formule`, async ({ page }) => {
      await ouvrir(page, adresse);

      const cartes = await page.locator('.formation').allTextContents();
      expect(cartes.length).toBeGreaterThan(0);
      expect(cartes.filter((texte) => FORMULES.test(texte))).toEqual([]);
    });
  }

  test('B2-07, B2-08 et B2-09 → les mots à la place des formules', async ({ page }) => {
    await ouvrir(page, `${baseSsr}/fr/formations`);
    const carte = (code: string): ReturnType<Page['locator']> =>
      page.locator('.formation').filter({ hasText: code });

    await expect(carte('B2-07')).toContainText('exponentielle');
    await expect(carte('B2-08')).toContainText('exponentielle');
    await expect(carte('B2-09')).toContainText(/probabilité de [AB] sachant [AB]/);
  });

  for (const cherche of ['référencement', 'amortissement', 'tableau croisé', 'lire du code']) {
    test(`« ${cherche} » → chaque carte trouvée montre ce texte`, async ({ page }) => {
      await ouvrir(page, `${baseSsr}/fr/formations`);
      await page.getByRole('searchbox', { name: 'Rechercher une formation' }).fill(cherche);

      const visibles = await page
        .locator('.formation')
        .evaluateAll((cartes) => cartes.map((carte) => (carte as HTMLElement).innerText));
      expect(visibles.length).toBeGreaterThan(0);
      expect(visibles.filter((texte) => !cherchable(texte).includes(cherchable(cherche)))).toEqual(
        [],
      );
    });
  }
});
