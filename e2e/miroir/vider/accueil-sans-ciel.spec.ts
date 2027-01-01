import { expect, test, type Page } from '@playwright/test';
import { erreursDe, ouvrir, sansContenu } from '../../vitrine/ouvrir';

const ANCIEN_DECOR = /constellation|étoile|\bciel\b/i;

const nomsEtTextes = (page: Page): Promise<string> =>
  page.evaluate(() =>
    [
      document.body.innerText,
      ...Array.from(document.querySelectorAll('[aria-label]'), (e) => e.getAttribute('aria-label')),
    ].join('\n'),
  );

const PAGES = [
  '/',
  '/projets',
  '/offer',
  '/presentation',
  '/contact',
  '/privacy',
  '/adresse-inconnue',
];

test.describe('VID-1 · le ciel a quitté le site', () => {
  test.beforeEach(({ page }) => sansContenu(page));

  for (const chemin of PAGES) {
    test(`VID-1 · ${chemin} ne parle ni de ciel, ni d’étoile`, async ({ page }) => {
      await ouvrir(page, chemin);

      expect(await nomsEtTextes(page)).not.toMatch(ANCIEN_DECOR);
    });
  }

  test('VID-1 · l’accueil a un titre, un lien vers le contact et aucun son', async ({ page }) => {
    await ouvrir(page, '/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.locator('main a[href*="/contact"]').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /\bson\b/i })).toHaveCount(0);
  });

  for (const lien of ['1.000102.Q2FtaWxsZQ', 'abîmé']) {
    test(`VID-1 · l’ancien lien partagé « ${lien} » ouvre l’accueil normal`, async ({ page }) => {
      const erreurs = erreursDe(page);
      await ouvrir(page, `/#constellation=${lien}`);

      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.locator('main').getByRole('dialog')).toHaveCount(0);
      expect(await nomsEtTextes(page)).not.toMatch(ANCIEN_DECOR);
      expect(erreurs.filter((erreur) => !erreur.includes('Failed to load resource'))).toEqual([]);
    });
  }
});
