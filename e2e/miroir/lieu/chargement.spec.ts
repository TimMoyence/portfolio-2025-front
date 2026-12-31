import { expect, test } from '@playwright/test';
import { SLUGS_DES_REALISATIONS } from '../../../src/testing/fixtures/slugs-des-realisations';
import { API_BASE } from '../../fixtures';
import { attendreAngular, sansContenu } from '../../vitrine/ouvrir';
import { attendreLaScene, laisserPasser, modulesDeLaTroisD, observerLaScene } from './scene';

const VITRINE = [
  '/',
  '/projets',
  ...SLUGS_DES_REALISATIONS.map((slug) => `/projets/${slug}`),
  '/offer',
  '/formations',
  '/formations/digitale',
  '/formations/cours',
  '/articles',
  '/presentation',
  '/contact',
  '/growth-audit',
];

const HORS_VITRINE = [
  '/cours/rejoindre',
  '/login',
  '/privacy',
  '/articles/une-edition',
  '/formations/audit-seo-diy',
  '/adresse-inconnue',
];

test.describe('LIEU-4 · la 3D ne se charge que dans la vitrine, depuis le site', () => {
  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
    await observerLaScene(page);
  });

  for (const chemin of VITRINE) {
    test(`LIEU-4 · ${chemin} charge la 3D`, async ({ page }) => {
      const modules = modulesDeLaTroisD(page);
      await page.goto(chemin);

      await expect
        .poll(async () => (await modules()).length, { timeout: 20_000 })
        .toBeGreaterThan(0);
      await expect(page.locator('app-lieu')).toHaveCount(1);
    });
  }

  for (const chemin of HORS_VITRINE) {
    test(`LIEU-4 · ${chemin} ne charge jamais la 3D`, async ({ page }) => {
      const modules = modulesDeLaTroisD(page);
      await page.goto(chemin);
      await attendreAngular(page);
      await page.waitForLoadState('networkidle');
      await laisserPasser(page, 2500);

      expect(await modules()).toEqual([]);
      await expect(page.locator('canvas')).toHaveCount(0);
    });
  }

  test('LIEU-4 · l’accueil n’appelle que le site et son API', async ({ page, baseURL }) => {
    test.slow();
    const adresses: URL[] = [];
    page.on('request', (requete) => {
      const adresse = new URL(requete.url());
      if (adresse.protocol.startsWith('http')) adresses.push(adresse);
    });
    const modules = modulesDeLaTroisD(page);
    await page.goto('/');
    await attendreLaScene(page);
    const servis = (fin: string): readonly string[] =>
      adresses.filter(({ pathname }) => pathname.endsWith(fin)).map(({ origin }) => origin);
    const site = new URL(baseURL ?? '').origin;

    await expect.poll(() => servis('.glb').length, { timeout: 20_000 }).toBeGreaterThan(0);
    await page.waitForLoadState('networkidle');

    expect(new Set(servis('.glb'))).toEqual(new Set([site]));
    expect(new Set(servis('.webp'))).toEqual(new Set([site]));
    expect(new Set((await modules()).map((module) => new URL(module).origin))).toEqual(
      new Set([site]),
    );
    const permis = [site, new URL(API_BASE).origin];
    expect(adresses.filter(({ origin }) => !permis.includes(origin)).map(String)).toEqual([]);
  });
});
