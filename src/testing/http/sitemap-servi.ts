import type { PublishedArticle } from '../../app/core/models/article.model';
import { buildBaseUrlFromRequest } from '../../server/rendu/url-utils';
import { lecteurDArticlesDuSitemap } from '../../server/seo/sitemap/article-sitemap';
import { routeDuSitemap } from '../../server/seo/sitemap/sitemap-route';
import { buildPublishedArticle } from '../factories/article.factory';
import { buildPageSeoFr, buildSeoMetadata } from '../factories/seo-metadata.factory';
import {
  buildRequeteExpress,
  createReponseExpressStub,
  type ReponseEnregistree,
} from '../factories/serveur/express.factory';
import { doublesDeLecteur, reponseJson } from './lecteur-http-simule';

export const LASTMOD_DE_LA_PAGE_DES_ARTICLES = '2026-09-09';

export function parutions(
  slug: string,
  locales: PublishedArticle['locales'],
  updated_at = '2026-12-20T05:15:00.000Z',
): PublishedArticle[] {
  return locales.map((locale) => buildPublishedArticle({ slug, locale, locales, updated_at }));
}

export async function sitemapServi(
  articles: readonly PublishedArticle[],
): Promise<ReponseEnregistree> {
  const { appels, dependances } = doublesDeLecteur(Date.UTC(2026, 11, 20));
  appels.and.callFake(async (input) => {
    const langue = new URL(String(input)).searchParams.get('locale');
    return reponseJson({
      items: articles.filter(({ locale }) => locale === langue),
      next_cursor: null,
    });
  });
  const reponse = createReponseExpressStub();
  await routeDuSitemap({
    lireMetadata: () =>
      buildSeoMetadata([
        buildPageSeoFr('articles', '/articles', {}, { lastmod: LASTMOD_DE_LA_PAGE_DES_ARTICLES }),
      ]),
    lireArticles: lecteurDArticlesDuSitemap({
      apiBaseUrl: 'https://asilidesign.fr/api/v1/portfolio25',
      ...dependances,
    }),
    lirePublicationsDeCours: () => Promise.resolve([]),
    baseUrlDe: buildBaseUrlFromRequest,
  })(buildRequeteExpress(), reponse.express);
  return reponse;
}
