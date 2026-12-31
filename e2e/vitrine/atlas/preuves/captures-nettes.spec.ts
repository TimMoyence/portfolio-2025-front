import { expect, test } from '@playwright/test';
import { ouvrir, sansAnimationNiContenu } from '../../ouvrir';

sansAnimationNiContenu();

test.describe('PRE-3 · une fiche ne montre jamais une image agrandie', () => {
  for (const { slug, densite, largeur } of [
    { slug: 'atlanticbike', densite: 2 },
    { slug: 'maria-naumenko', densite: 2 },
    { slug: 'musaium', densite: 1 },
    { slug: 'portail-eg', densite: 1 },
  ].flatMap((fiche) => [1280, 1366, 1440].map((largeur) => ({ ...fiche, largeur })))) {
    test.describe(`PRE-3 · ${slug}, ${largeur} px, densité ${densite}`, () => {
      test.use({ viewport: { width: largeur, height: 900 }, deviceScaleFactor: densite });

      test(`PRE-3 · ${slug} : au moins un pixel d image par pixel d écran`, async ({ page }) => {
        await ouvrir(page, `/projets/${slug}`);
        const mesures = await page
          .locator('.visuel img')
          .evaluate(async (visuel: HTMLImageElement) => {
            const fichier = new Image();
            fichier.src = visuel.currentSrc || visuel.src;
            await fichier.decode();
            return {
              naturelle: fichier.naturalWidth,
              affichee: Math.floor(visuel.clientWidth * devicePixelRatio),
            };
          });

        expect(mesures.affichee).toBeGreaterThan(1000);
        expect(mesures.naturelle).toBeGreaterThanOrEqual(mesures.affichee);
      });
    });
  }

  test('PRE-3 · atlanticbike sur un téléphone de densité 1 : une petite image suffit', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await ouvrir(page, '/projets/atlanticbike');
    const visuel = page.locator('.visuel img');
    await visuel.scrollIntoViewIfNeeded();

    const servie = await visuel.evaluate(async (image: HTMLImageElement) => {
      await image.decode();
      return image.currentSrc;
    });

    expect(servie).toMatch(/\/(360|400)\.webp$/);
  });

  for (const slug of ['gestion-de-chais', 'ifs-academy']) {
    test(`PRE-3 · ${slug} : pas de grande photo, le récit est là`, async ({ page }) => {
      await ouvrir(page, `/projets/${slug}`);

      await expect(page.locator('.recit section')).toHaveCount(3);
      await expect(page.locator('.visuel')).toHaveCount(0);
    });
  }
});
