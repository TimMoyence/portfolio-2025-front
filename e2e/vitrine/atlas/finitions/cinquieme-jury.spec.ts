import { expect, test } from '@playwright/test';
import { ORDINATEUR, ouvrir, ouvrirALaTaille, sansAnimationNiContenu } from '../../ouvrir';

sansAnimationNiContenu();

test.describe('CJ-4 · les fiches montrent une mesure datée', () => {
  for (const [slug, performance, accessibilite] of [
    ['atlanticbike', '95', '100'],
    ['maria-naumenko', '95', '96'],
  ]) {
    test(`CJ-4 · ${slug} : la note, sa date et sa méthode`, async ({ page }) => {
      await ouvrir(page, `/projets/${slug}`);
      const mesures = page.locator('.fiche-mesures');

      await expect(mesures.locator('dd')).toHaveText([performance, accessibilite]);
      await expect(mesures).toContainText('26 décembre 2026');
      await expect(mesures).toContainText('Lighthouse');
    });
  }

  test('CJ-4 · un projet sans mesure publique n en affiche aucune', async ({ page }) => {
    await ouvrir(page, '/projets/gestion-de-chais');

    await expect(page.locator('.fiche-partie')).toHaveCount(3);
    await expect(page.locator('.fiche-mesures')).toHaveCount(0);
  });
});

test('CJ-5 · la fiche des chais montre son visuel en grand', async ({ page }) => {
  await ouvrirALaTaille(page, '/projets/gestion-de-chais', ORDINATEUR);

  const visuel = page.locator('.vues img');
  await expect(visuel).toHaveCount(1);

  expect((await visuel.boundingBox())!.width).toBeGreaterThan(1000);
});

test('CJ-6 · l accroche de l accueil ne s arrête pas aux artisans', async ({ page }) => {
  await ouvrir(page, '/');

  await expect(page.locator('.hero .lead')).toContainText('cabinets');
  await expect(page.locator('.hero .lead')).toContainText('formateurs');
});
