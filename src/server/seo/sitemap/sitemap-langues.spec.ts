import type { PublishedArticle } from '../../../app/core/models/article.model';
import { parutions, sitemapServi } from '../../../testing/http/sitemap-servi';

const SITE = 'https://asilidesign.fr';
const SLUG = 'morning-brief-2026-12-20';

const liensParAdresse = async (
  articles: readonly PublishedArticle[],
): Promise<Record<string, string[][]>> => {
  const { corps } = await sitemapServi(articles);
  const entrees = new DOMParser()
    .parseFromString(corps ?? '', 'application/xml')
    .querySelectorAll('url');
  return Object.fromEntries(
    Array.from(entrees, (entree) => [
      entree.querySelector('loc')?.textContent?.replace(SITE, ''),
      Array.from(entree.getElementsByTagName('xhtml:link'), (lien) => [
        lien.getAttribute('hreflang') ?? '',
        (lien.getAttribute('href') ?? '').replace(SITE, ''),
      ]),
    ]),
  );
};

const LIENS_DE_LA_PAGE = [
  ['fr', '/fr/articles'],
  ['en', '/en/articles'],
  ['x-default', '/fr/articles'],
];
const PAGE_DES_ARTICLES = {
  '/fr/articles': LIENS_DE_LA_PAGE,
  '/en/articles': LIENS_DE_LA_PAGE,
};

describe('sitemap — langues de chaque article', () => {
  it('SEO-2 · relie les deux pages d une édition parue en français et en anglais', async () => {
    const liens = [
      ['fr', `/fr/articles/${SLUG}`],
      ['en', `/en/articles/${SLUG}`],
      ['x-default', `/fr/articles/${SLUG}`],
    ];

    expect(await liensParAdresse(parutions(SLUG, ['fr', 'en']))).toEqual({
      ...PAGE_DES_ARTICLES,
      [`/fr/articles/${SLUG}`]: liens,
      [`/en/articles/${SLUG}`]: liens,
    });
  });

  it('SEO-2 · n annonce aucune page anglaise pour une édition française', async () => {
    expect(await liensParAdresse(parutions(SLUG, ['fr']))).toEqual({
      ...PAGE_DES_ARTICLES,
      [`/fr/articles/${SLUG}`]: [
        ['fr', `/fr/articles/${SLUG}`],
        ['x-default', `/fr/articles/${SLUG}`],
      ],
    });
  });

  it('SEO-2 · n annonce ni page française ni x-default pour une édition anglaise', async () => {
    expect(await liensParAdresse(parutions(SLUG, ['en']))).toEqual({
      ...PAGE_DES_ARTICLES,
      [`/en/articles/${SLUG}`]: [['en', `/en/articles/${SLUG}`]],
    });
  });
});
