import { expect, test, type Page } from '@playwright/test';
import { zArticleListResponseDto, zPublishedArticleResponseDto } from '../../../contrat/zod.gen';
import { buildRecitDuMatin } from '../../../src/testing/factories/article.factory';
import { intercepterApi, servirJson, servirSansContenu } from '../../fixtures';
import { attendreAngular, ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';

const RECIT = buildRecitDuMatin({ slug: 'recit-du-quai' });

const VISUELS = [
  { nom: 'carte de partage', largeur: 1200, hauteur: 630 },
  { nom: 'photo de presse', largeur: 1200, hauteur: 800 },
] as const;

const servirLesVisuels = (page: Page, largeur: number, hauteur: number) =>
  page.route(/cdn\.anthropic\.com|techcrunch\.com/, (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${hauteur}"/>`,
    }),
  );

const partRognee = (page: Page): Promise<readonly number[]> =>
  page.locator('app-image-creditee img').evaluateAll(async (images) => {
    const lues = images as HTMLImageElement[];
    for (const image of lues) image.loading = 'eager';
    await Promise.all(lues.map((image) => image.decode()));
    return lues.map((image) => {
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
        await servirLesVisuels(page, largeur, hauteur);
        await intercepterApi(page, async (route, chemin) => {
          if (chemin.endsWith('/articles')) {
            await servirJson(route, zArticleListResponseDto, { items: [RECIT], next_cursor: null });
          } else if (chemin.endsWith(RECIT.slug)) {
            await servirJson(route, zPublishedArticleResponseDto, RECIT);
          } else {
            await servirSansContenu(route);
          }
        });

        await page.goto('/articles');
        await attendreAngular(page);
        await expect(page.locator('app-image-creditee')).toHaveCount(1);
        expect(await partRognee(page)).toEqual([0]);

        await page.goto(`/articles/${RECIT.slug}`);
        await attendreAngular(page);
        await expect(page.locator('app-image-creditee')).toHaveCount(2);
        expect(await partRognee(page)).toEqual([0, 0]);
      });
    }
  }
});
