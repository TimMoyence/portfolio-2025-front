import { expect, test, type Page, type Route } from '@playwright/test';
import { ECRANS_DE_LIGHTHOUSE, sansContenu } from '../../vitrine/ouvrir';
import { PAGES_ILLUSTREES, PHOTOS_DE_PRESSE, photoDePresse, servirLeRecit } from './recit-illustre';

const IMAGES = /\.webp(\?|$)/;

const PAGES_DU_SITE = [
  '/',
  '/projets',
  '/offer',
  '/presentation',
  '/projets/musaium',
  '/projets/morning-brief',
  '/projets/slide-shot',
  '/projets/atlanticbike',
];

const hauteurs = (page: Page): Promise<number[]> =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('main img'), (image) =>
      Math.round(image.getBoundingClientRect().height),
    ),
  );

const hauteursAvantEtApres = async (
  page: Page,
  chemin: string,
  images: RegExp,
  servir: (route: Route) => Promise<void>,
): Promise<{ avant: number[]; apres: number[] }> => {
  const retenues: Route[] = [];
  await page.route(images, (route) => {
    retenues.push(route);
  });
  await page.goto(chemin, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('main img').first()).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  const avant = await hauteurs(page);

  await page.unroute(images);
  await page.route(images, servir);
  await Promise.all(retenues.map(servir));
  await page.evaluate(() =>
    Promise.all(
      Array.from(document.querySelectorAll<HTMLImageElement>('main img'), (image) => {
        image.loading = 'eager';
        return image.decode();
      }),
    ),
  );
  return { avant, apres: await hauteurs(page) };
};

for (const { nom, viewport, deviceScaleFactor } of ECRANS_DE_LIGHTHOUSE) {
  test.describe(`IMG-2 · une image qui arrive ne pousse pas la page (${nom})`, () => {
    test.use({ viewport, deviceScaleFactor });

    for (const chemin of PAGES_DU_SITE) {
      test(`IMG-2 · ${chemin} en ${nom}`, async ({ page }) => {
        await sansContenu(page);

        const { avant, apres } = await hauteursAvantEtApres(page, chemin, IMAGES, (route) =>
          route.continue(),
        );

        expect(apres).toEqual(avant);
      });
    }

    for (const { chemin } of PAGES_ILLUSTREES) {
      test(`IMG-2 · ${chemin}, photo de presse presque carrée, en ${nom}`, async ({ page }) => {
        await servirLeRecit(page);

        const { avant, apres } = await hauteursAvantEtApres(
          page,
          chemin,
          PHOTOS_DE_PRESSE,
          (route) => route.fulfill(photoDePresse(1200, 1004)),
        );

        expect(apres).toEqual(avant);
      });
    }
  });
}
