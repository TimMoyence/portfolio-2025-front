import { DOCUMENT } from '@angular/common';
import { HttpTestingController } from '@angular/common/http/testing';
import { Component, LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../../environments/environment';
import { buildPublishedArticle } from '../../../../testing/factories/article.factory';
import { setupTestBed } from '../../../../testing/setup-test-bed';
import type { LocaleDuSite } from '../../../core/config/locale-de-la-page';
import { SeoManagerComponent } from '../../../shared/components/seo-manager.component';
import { ArticleDetailComponent } from './article-detail.component';

@Component({ standalone: true, template: '' })
class PageVideComponent {}

const SITE = 'https://asilidesign.fr';
const SLUG = 'morning-brief-2026-12-20';
const FRANCAISE = `${SITE}/fr/articles/${SLUG}`;
const ANGLAISE = `${SITE}/en/articles/${SLUG}`;
const BILINGUE = { fr: FRANCAISE, en: ANGLAISE, 'x-default': FRANCAISE };
const AUCUNE_LANGUE = { hreflang: {}, alternates: [] };

async function ouvrirLeSite(langue: LocaleDuSite) {
  setupTestBed({
    appConfig: { baseUrl: SITE },
    providers: [
      { provide: LOCALE_ID, useValue: langue },
      provideRouter([
        { path: 'articles/:slug', component: ArticleDetailComponent },
        { path: 'contact', component: PageVideComponent, data: { seoKey: 'contact' } },
      ]),
    ],
  });
  TestBed.createComponent(SeoManagerComponent);
  const navigateur = await RouterTestingHarness.create();
  const http = TestBed.inject(HttpTestingController);
  const { head } = TestBed.inject(DOCUMENT);

  const demander = async (slug: string) => {
    await navigateur.navigateByUrl(`/articles/${slug}`);
    return http.expectOne(({ url }) => url === `${environment.apiBaseUrl}/articles/${slug}`);
  };

  return {
    ouvrir: async (locales: LocaleDuSite[]) =>
      (await demander(SLUG)).flush(buildPublishedArticle({ slug: SLUG, locale: langue, locales })),
    ouvrirUneIntrouvable: async () =>
      (await demander('inconnue')).flush(null, { status: 404, statusText: 'Not Found' }),
    ouvrirContact: () => navigateur.navigateByUrl('/contact'),
    langues: () => ({
      hreflang: Object.fromEntries(
        Array.from(head.querySelectorAll('link[hreflang]'), (lien) => [
          lien.getAttribute('hreflang'),
          lien.getAttribute('href'),
        ]),
      ),
      alternates: Array.from(
        head.querySelectorAll('meta[property="og:locale:alternate"]'),
        (meta) => meta.getAttribute('content'),
      ),
    }),
    langueDeLArticle: () =>
      Array.from(
        head.querySelectorAll('script[type="application/ld+json"]'),
        (script) => JSON.parse(script.textContent ?? '{}') as Record<string, unknown>,
      ).find((bloc) => bloc['@type'] === 'Article')?.['inLanguage'],
  };
}

describe('ArticleDetailComponent — langues annoncées aux moteurs', () => {
  const cas: {
    cas: string;
    langue: LocaleDuSite;
    locales: LocaleDuSite[];
    hreflang: Record<string, string>;
    alternates: string[];
  }[] = [
    {
      cas: 'la page française d une édition bilingue',
      langue: 'fr',
      locales: ['fr', 'en'],
      hreflang: BILINGUE,
      alternates: ['en_US'],
    },
    {
      cas: 'la page anglaise d une édition bilingue',
      langue: 'en',
      locales: ['fr', 'en'],
      hreflang: BILINGUE,
      alternates: ['fr_FR'],
    },
    {
      cas: 'une édition parue en français seulement',
      langue: 'fr',
      locales: ['fr'],
      hreflang: { fr: FRANCAISE, 'x-default': FRANCAISE },
      alternates: [],
    },
    {
      cas: 'une édition parue en anglais seulement',
      langue: 'en',
      locales: ['en'],
      hreflang: { en: ANGLAISE },
      alternates: [],
    },
  ];

  cas.forEach(({ cas: nom, langue, locales, hreflang, alternates }) => {
    it(`SEO-1 · ${nom}`, async () => {
      const site = await ouvrirLeSite(langue);

      await site.ouvrir(locales);

      expect(site.langues()).toEqual({ hreflang, alternates });
      expect(site.langueDeLArticle()).toBe(langue);
    });
  });

  it('SEO-1 · une édition introuvable n annonce aucune langue, même après une édition bilingue', async () => {
    const site = await ouvrirLeSite('fr');
    await site.ouvrirUneIntrouvable();
    expect(site.langues()).toEqual(AUCUNE_LANGUE);

    await site.ouvrir(['fr', 'en']);
    expect(site.langues().hreflang).toEqual(BILINGUE);

    await site.ouvrirUneIntrouvable();
    expect(site.langues()).toEqual(AUCUNE_LANGUE);
  });

  it('SEO-1 · une page du site ouverte après une édition française annonce ses deux langues', async () => {
    const site = await ouvrirLeSite('fr');
    await site.ouvrir(['fr']);

    await site.ouvrirContact();

    expect(site.langues()).toEqual({
      hreflang: {
        fr: `${SITE}/fr/contact`,
        en: `${SITE}/en/contact`,
        'x-default': `${SITE}/fr/contact`,
      },
      alternates: ['en_US'],
    });
  });
});
