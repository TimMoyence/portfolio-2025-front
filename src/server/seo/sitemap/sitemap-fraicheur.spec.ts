import type { PublishedArticle } from '../../../app/core/models/article.model';
import {
  LASTMOD_DE_LA_PAGE_DES_ARTICLES,
  parutions,
  sitemapServi,
} from '../../../testing/http/sitemap-servi';
import { lastmodDeLaPage } from '../../../testing/page/sitemap-xml';

describe('sitemap — fraîcheur', () => {
  const datesDeLaPage = async (articles: readonly PublishedArticle[]) => {
    const { corps } = await sitemapServi(articles);
    return {
      fr: lastmodDeLaPage(corps, '/fr/articles'),
      en: lastmodDeLaPage(corps, '/en/articles'),
    };
  };

  const DU_19 = parutions('morning-brief-2026-12-19', ['fr', 'en'], '2026-12-19T05:15:00.000Z');
  const DU_20 = parutions('morning-brief-2026-12-20', ['fr'], '2026-12-20T05:15:00.000Z');

  it('SEO-3 · date la page des articles, langue par langue, de leur dernier article', async () => {
    const attendues = { fr: '2026-12-20', en: '2026-12-19' };

    expect(await datesDeLaPage([...DU_19, ...DU_20])).toEqual(attendues);
    expect(await datesDeLaPage([...DU_20, ...DU_19])).toEqual(attendues);
  });

  it('SEO-3 · garde la date du fichier pour une langue sans article', async () => {
    expect(await datesDeLaPage(DU_20)).toEqual({
      fr: '2026-12-20',
      en: LASTMOD_DE_LA_PAGE_DES_ARTICLES,
    });
    expect(await datesDeLaPage([])).toEqual({
      fr: LASTMOD_DE_LA_PAGE_DES_ARTICLES,
      en: LASTMOD_DE_LA_PAGE_DES_ARTICLES,
    });
  });

  it('SEO-3 · ne fait jamais reculer la date du fichier', async () => {
    const ancienne = parutions(
      'morning-brief-2026-09-01',
      ['fr', 'en'],
      '2026-09-01T05:15:00.000Z',
    );

    expect(await datesDeLaPage(ancienne)).toEqual({
      fr: LASTMOD_DE_LA_PAGE_DES_ARTICLES,
      en: LASTMOD_DE_LA_PAGE_DES_ARTICLES,
    });
  });

  it('SEO-3 · se relit au bout d une heure', async () => {
    const { entetes } = await sitemapServi([]);

    expect(entetes['Cache-Control']).toBe('public, max-age=3600, s-maxage=3600');
  });
});
