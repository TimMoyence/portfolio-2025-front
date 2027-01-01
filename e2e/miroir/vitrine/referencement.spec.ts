import { expect, test } from '@playwright/test';
import seo from '../../../src/assets/seo/seo-metadata.json';
import { baseAnglaise, baseSsr, exigerLaPorteSsr } from '../../porte-ssr';

interface PageServie {
  readonly path: string;
  readonly index: boolean;
  readonly locales: Readonly<
    Record<'fr' | 'en', { readonly title: string; readonly description: string }>
  >;
}

const SITE = 'https://asilidesign.fr';
const PAGES = (seo.pages as unknown as readonly PageServie[]).filter(({ index }) => index);
const VITRINE = /^\/(projets.*|offer|presentation|contact|growth-audit)?$/;

test.describe('REF-1 · chaque adresse garde sa réponse et son référencement', () => {
  exigerLaPorteSsr({ anglaise: true });

  test('REF-1 · trente-deux pages indexables', () => {
    expect(PAGES).toHaveLength(32);
  });

  for (const langue of ['fr', 'en'] as const) {
    for (const { path, locales } of PAGES) {
      test(`REF-1 · /${langue}${path} : titre, description, canonique et lecture servis`, async ({
        page,
        request,
      }) => {
        const base = langue === 'fr' ? baseSsr : baseAnglaise;
        const reponse = await request.get(`${base}/${langue}${path}`, { maxRedirects: 0 });
        expect(reponse.status()).toBe(200);
        const lu = await page.evaluate(
          ([html, selecteur]) => {
            const servi = new DOMParser().parseFromString(html, 'text/html');
            const attribut = (cible: string, nom: string) =>
              servi.querySelector(cible)?.getAttribute(nom);
            return {
              titre: servi.title,
              description: attribut('meta[name="description"]', 'content'),
              canonique: attribut('link[rel="canonical"]', 'href'),
              robots: attribut('meta[name="robots"]', 'content') ?? '',
              titres: servi.querySelectorAll('h1').length,
              lecture: (servi.querySelector(selecteur)?.textContent ?? '').trim().length,
            };
          },
          [await reponse.text(), 'main .papier'] as const,
        );

        expect(lu).toMatchObject({
          titre: locales[langue].title,
          description: locales[langue].description,
          canonique: `${SITE}/${langue}${path}`,
          titres: 1,
        });
        expect(lu.robots).not.toContain('noindex');
        if (VITRINE.test(path)) expect(lu.lecture).toBeGreaterThan(200);
      });
    }
  }

  for (const [ancienne, cible] of [
    ['/fr/projets/innovmind', '/fr/projets/musaium'],
    ['/fr/projets/asilidesign', '/fr/projets'],
  ]) {
    test(`REF-1 · ${ancienne} redirige en 301 vers ${cible}`, async ({ request }) => {
      const reponse = await request.get(`${baseSsr}${ancienne}`, { maxRedirects: 0 });

      expect(reponse.status()).toBe(301);
      expect(reponse.headers()['location']).toMatch(new RegExp(`${cible}$`));
    });
  }

  test('REF-1 · une adresse inconnue répond 404 en noindex', async ({ request }) => {
    const reponse = await request.get(`${baseSsr}/fr/adresse-inconnue`);

    expect(reponse.status()).toBe(404);
    expect(await reponse.text()).toMatch(/<meta name="robots" content="noindex/);
  });

  for (const chemin of ['/fr/cours/rejoindre', '/fr/login']) {
    test(`REF-1 · ${chemin} n’est jamais indexable`, async ({ request }) => {
      const reponse = await request.get(`${baseSsr}${chemin}`);
      const consigne =
        reponse.headers()['x-robots-tag'] ??
        /<meta name="robots" content="([^"]*)"/.exec(await reponse.text())?.[1];

      expect(consigne).toContain('noindex');
    });
  }

  test('REF-1 · le plan du site porte les pages indexables, et elles seules', async ({
    request,
  }) => {
    const plan = await (await request.get(`${baseSsr}/sitemap.xml`)).text();
    const adresses = [...plan.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      ([, adresse]) => new URL(adresse).pathname,
    );
    const vitrine = adresses.filter((adresse) => !/\/(articles\/|formations\/b\d)/.test(adresse));

    expect([...new Set(vitrine)].sort()).toEqual(
      PAGES.flatMap(({ path }) => [`/fr${path}`, `/en${path}`]).sort(),
    );
  });

  test('REF-1 · les travaux se partagent sous « Travaux d’Asili Design »', async ({ request }) => {
    const html = await (await request.get(`${baseSsr}/fr/projets`)).text();

    expect(html).toMatch(/<title[^>]*>Travaux — Sites web, apps &amp; outils sur mesure<\/title>/);
    expect(html).toMatch(/property="og:title" content="Travaux d’Asili Design"/);
  });
});
