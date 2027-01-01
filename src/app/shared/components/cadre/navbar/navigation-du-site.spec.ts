import { METADONNEES_DU_SITE } from '../../../../core/seo/site-servi';
import { type BlocJsonLd, jsonLdDeLaPage } from '../../../../core/seo/json-ld';
import type { SeoMetadataFile } from '../../../../core/seo/seo-metadata.model';
import {
  buildPageSeoFr,
  buildSeoMetadata,
} from '../../../../../testing/factories/seo-metadata.factory';
import { navbarMontee } from '../../../../../testing/page/navbar-montee';

const navigationDuSite = (
  langue: string,
  metadonnees: SeoMetadataFile = METADONNEES_DU_SITE,
): BlocJsonLd | undefined =>
  jsonLdDeLaPage(metadonnees, langue).find((bloc) => bloc['@type'] === 'SiteNavigationElement');

const cheminDe = (url: string): string => new URL(url, 'https://asilidesign.fr').pathname;

describe('SEO-4 · la navigation du site reprend le menu, écrite une seule fois', () => {
  const page = navbarMontee();

  const ADRESSES = ['/projets', '/offer', '/formations', '/articles', '/presentation', '/contact'];

  for (const [langue, noms] of [
    ['fr', ['Travaux', 'Créer un site', 'Apprendre', 'Journal', 'Tim', 'Contact']],
    ['en', ['Work', 'Build a website', 'Learn', 'Journal', 'Tim', 'Contact']],
  ] as const) {
    it(`SEO-4 · en ${langue} : les six entrées du menu, nommées par leur nom court, sans paramètre`, () => {
      expect(navigationDuSite(langue)).toEqual(
        jasmine.objectContaining({
          name: [...noms],
          url: ADRESSES.map((adresse) => `https://asilidesign.fr/${langue}${adresse}`),
        }),
      );
    });
  }

  it('SEO-4 · les liens du menu suivent, dans l ordre, la liste de navigation', () => {
    const liens = Array.from(page.racine.querySelectorAll('[data-menu] a')).map((lien) =>
      cheminDe(lien.getAttribute('href') ?? ''),
    );

    expect(liens).toEqual(ADRESSES);
    expect(liens).toEqual([...(METADONNEES_DU_SITE.global?.navigation ?? [])]);
  });

  it('SEO-4 · un chemin de navigation sans page indexable est refusé', () => {
    const metadonnees = buildSeoMetadata([buildPageSeoFr('offer', '/offer')], {
      global: { localBusiness: {}, navigation: ['/offer', '/x'] },
    });

    expect(() => navigationDuSite('fr', metadonnees)).toThrowError(
      'chemin de navigation sans page indexable : /x',
    );
  });
});
