import type { Page } from '@playwright/test';
import { zArticleListResponseDto, zPublishedArticleResponseDto } from '../../../contrat/zod.gen';
import { buildRecitDuMatin } from '../../../src/testing/factories/article.factory';
import { intercepterApi, servirJson, servirSansContenu } from '../../fixtures';

const RECIT = buildRecitDuMatin({ slug: 'recit-du-quai' });

export const PHOTOS_DE_PRESSE = /cdn\.anthropic\.com|techcrunch\.com/;

export const PAGES_ILLUSTREES = [
  { chemin: '/articles', photos: 1 },
  { chemin: `/articles/${RECIT.slug}`, photos: 2 },
] as const;

export const photoDePresse = (largeur: number, hauteur: number) => ({
  contentType: 'image/svg+xml',
  body: `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${hauteur}"/>`,
});

export const servirLeRecit = (page: Page): Promise<void> =>
  intercepterApi(page, async (route, chemin) => {
    if (chemin.endsWith('/articles')) {
      await servirJson(route, zArticleListResponseDto, { items: [RECIT], next_cursor: null });
    } else if (chemin.endsWith(RECIT.slug)) {
      await servirJson(route, zPublishedArticleResponseDto, RECIT);
    } else {
      await servirSansContenu(route);
    }
  });
