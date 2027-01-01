import { expect, test } from '@playwright/test';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';

const FICHES = [
  'atlanticbike',
  'maria-naumenko',
  'musaium',
  'gestion-de-chais',
  'ifs-academy',
  'zenfirst-renta',
  'morning-brief',
  'portail-eg',
  'schema-atlas',
  'slide-shot',
  'outillage-claude',
  'fourmizzz-suite',
];

test.describe('VID-2 · les fiches gardent leurs faits, sans démo ni constellation', () => {
  test.beforeEach(({ page }) => sansContenu(page));

  for (const slug of FICHES) {
    test(`VID-2 · ${slug} raconte le projet, sans rien à jouer`, async ({ page }) => {
      await ouvrir(page, `/projets/${slug}`);
      const fiche = page.locator('main article');

      await expect(fiche.getByRole('heading', { level: 2 }).nth(2)).toBeVisible();
      await expect(
        fiche.locator(':is(input, select, textarea, button):not(app-ronde-des-projets *)'),
      ).toHaveCount(0);
      await expect(fiche.getByText(/constellation/i)).toHaveCount(0);
    });
  }

  test('VID-2 · le site ne se présente plus comme un projet', async ({ page }) => {
    await ouvrir(page, '/projets');

    await expect(page.locator('main a[href$="/projets/atlanticbike"]').first()).toBeVisible();
    await expect(page.locator('a[href$="/projets/asilidesign"]')).toHaveCount(0);
  });

  test('VID-2 · AtlanticBike garde son site et ses mesures datées', async ({ page }) => {
    await ouvrir(page, '/projets/atlanticbike');
    const fiche = page.locator('main article');

    await expect(fiche.locator('a[href="https://www.atlanticbike.fr"]')).toBeVisible();
    await expect(fiche.locator('dd')).toHaveText(['95', '100']);
    await expect(fiche).toContainText('26 décembre 2026');
    await expect(fiche).toContainText('médiane de trois passages');
  });

  test('VID-2 · Musaium garde l’App Store et appelle pour une app mobile', async ({ page }) => {
    await ouvrir(page, '/projets/musaium');
    const fiche = page.locator('main article');

    await expect(fiche.locator('a[href="https://musaium.com"]')).toBeVisible();
    await expect(fiche.locator('a[href*="apps.apple.com"]')).toBeVisible();
    await expect(fiche.locator('a[href*="/contact?besoin=app-mobile"]')).toBeVisible();
  });

  test('VID-2 · le code libre reste ouvert et un outil sans site n’en promet pas', async ({
    page,
  }) => {
    await ouvrir(page, '/projets/slide-shot');
    await expect(
      page.locator('main article a[href="https://github.com/TimMoyence/slide-shot"]'),
    ).toBeVisible();

    await ouvrir(page, '/projets/schema-atlas');
    await expect(page.getByRole('link', { name: 'Voir le site en ligne' })).toHaveCount(0);
  });
});
