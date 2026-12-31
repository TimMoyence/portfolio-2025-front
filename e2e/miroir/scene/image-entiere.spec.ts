import { expect, test, type Page } from '@playwright/test';
import { attendreAngular, ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';
import {
  PAGES_ILLUSTREES,
  PHOTOS_DE_PRESSE,
  photoDePresse,
  servirLeRecit,
} from '../images/recit-illustre';

const VISUELS = [
  { nom: 'carte de partage', largeur: 1200, hauteur: 630 },
  { nom: 'photo de presse', largeur: 1200, hauteur: 800 },
  { nom: 'photo carrée', largeur: 1000, hauteur: 1000 },
] as const;

const partRognee = (page: Page): Promise<readonly number[]> =>
  page.locator('app-image-creditee img').evaluateAll(async (images) => {
    const lues = images as HTMLImageElement[];
    for (const image of lues) image.loading = 'eager';
    await Promise.all(lues.map((image) => image.decode()));
    return lues.map((image) => {
      if (getComputedStyle(image).objectFit === 'contain') return 0;
      const naturel = image.naturalWidth / image.naturalHeight;
      const montre = image.clientWidth / image.clientHeight;
      return Math.round(Math.abs(1 - montre / naturel) * 100);
    });
  });

test.describe('IMG-1 · une image de presse se montre en entier', () => {
  for (const { nom, largeur, hauteur } of VISUELS) {
    for (const fenetre of [ORDINATEUR, TELEPHONE]) {
      test(`IMG-1 · ${nom}, au Journal et dans l’édition, à ${fenetre.width} px`, async ({
        page,
      }) => {
        await page.setViewportSize(fenetre);
        await page.route(PHOTOS_DE_PRESSE, (route) =>
          route.fulfill(photoDePresse(largeur, hauteur)),
        );
        await servirLeRecit(page);

        for (const { chemin, photos } of PAGES_ILLUSTREES) {
          await page.goto(chemin);
          await attendreAngular(page);
          await expect(page.locator('app-image-creditee')).toHaveCount(photos);
          expect(await partRognee(page)).toEqual(Array.from({ length: photos }, () => 0));
        }
      });
    }
  }
});
