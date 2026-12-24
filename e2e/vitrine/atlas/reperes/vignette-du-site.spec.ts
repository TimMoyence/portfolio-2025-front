import { expect, test, type Page } from '@playwright/test';
import { luminance } from '../../../../src/testing/rendu/contraste';
import { ouvrir, sansContenu } from '../../ouvrir';

const LARGEURS = [360, 400, 480, 560, 640, 680, 800, 960, 1000, 1200];
const PAS_DU_RELEVE = 5;

const DEJA_EN_CACHE = [
  '/assets/images/projects/sites/asilidesign/',
  '/assets/icons/chevron-down.svg',
];

const lireLImage = (page: Page, adresse: string) =>
  page.evaluate(
    async ({ adresse, pas }) => {
      const image = await createImageBitmap(await (await fetch(adresse)).blob());
      const toile = new OffscreenCanvas(image.width, image.height);
      const pinceau = toile.getContext('2d')!;
      pinceau.drawImage(image, 0, 0);
      const { data } = pinceau.getImageData(0, 0, image.width, image.height);
      const pixels: [number, number, number, number][] = [];
      for (let y = 0; y < image.height; y += pas) {
        for (let x = 0; x < image.width; x += pas) {
          const rang = 4 * (y * image.width + x);
          pixels.push([data[rang], data[rang + 1], data[rang + 2], 1]);
        }
      }
      return { taille: [image.width, image.height], pixels };
    },
    { adresse, pas: PAS_DU_RELEVE },
  );

test.describe('VIT-1 · la vignette montre l Atlas', () => {
  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
    await ouvrir(page, '/projets');
  });

  test('VIT-1 · fiche, grille et liste de Contact : aucune adresse déjà en cache pour un an', async ({
    page,
  }) => {
    const vignette = page.getByRole('img', { name: 'Capture du site asilidesign.fr' });
    const grille = `${await vignette.getAttribute('src')} ${await vignette.getAttribute('srcset')}`;
    await ouvrir(page, '/projets/asilidesign');
    const fiche = await vignette.getAttribute('src');
    await ouvrir(page, '/contact');
    const chevron = await page
      .locator('main select')
      .first()
      .evaluate((liste) => getComputedStyle(liste.parentElement!).backgroundImage);

    expect(grille.match(/\.webp/g)).toHaveLength(LARGEURS.length + 1);
    expect(chevron).toContain('.svg');
    expect(
      DEJA_EN_CACHE.filter((adresse) => `${grille} ${fiche} ${chevron}`.includes(adresse)),
    ).toEqual([]);
  });

  for (const largeur of LARGEURS) {
    test(`VIT-1 · ${largeur}.webp : à sa taille, plus de la moitié en nuit`, async ({ page }) => {
      const servies = await page
        .getByRole('img', { name: 'Capture du site asilidesign.fr' })
        .getAttribute('srcset');
      const adresse = servies!.split(', ').find((variante) => variante.endsWith(` ${largeur}w`))!;
      const { taille, pixels } = await lireLImage(page, adresse.split(' ')[0]);

      expect(taille).toEqual([largeur, (largeur * 5) / 8]);
      expect(
        pixels.filter((pixel) => luminance(pixel) < 0.05).length / pixels.length,
      ).toBeGreaterThan(0.5);
    });
  }
});
