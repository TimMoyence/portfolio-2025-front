import {
  cheminDeLaFormation,
  FORMATIONS_EN_LIGNE,
} from '../../app/core/config/formations-en-ligne';
import { type BlocJsonLd, jsonLdDeLaPage } from '../../app/core/seo/json-ld';
import type { SeoPageEntry } from '../../app/core/seo/seo-metadata.model';
import { METADONNEES_DU_SITE } from '../../app/core/seo/site-servi';
import { CONTENUS } from '../../app/features/formations/en-ligne/contenus/contenus';

const RELUE_LE = '2026-12-19';

const PROMESSES_RETIREES =
  /testes en conditions reelles|tested in real conditions|21 slides|midjourney|solopreneurs/i;

const pageA = (chemin: string): SeoPageEntry => {
  const page = METADONNEES_DU_SITE.pages.find(({ path }) => path === chemin);
  if (page === undefined) throw new Error(`aucune page à ${chemin}`);
  return page;
};

const blocDe = (
  type: string,
  langue: string,
  page: SeoPageEntry,
): Record<string, unknown> | undefined =>
  jsonLdDeLaPage(METADONNEES_DU_SITE, langue, page).find(
    (bloc: BlocJsonLd) => bloc['@type'] === type,
  );

describe('CAT-3 · ce que Google reçoit des formations gratuites', () => {
  for (const { slug } of FORMATIONS_EN_LIGNE) {
    for (const langue of ['fr', 'en'] as const) {
      it(`CAT-3 · ${slug} (${langue}) : titre, description, personne du site et date de relecture`, () => {
        const page = pageA(cheminDeLaFormation(slug));
        const servie = page.locales[langue];
        const cours = blocDe('Course', langue, page);

        expect(servie?.title).toBeTruthy();
        expect(servie?.description).toBeTruthy();
        expect(cours?.['author']).toEqual({ '@id': 'https://asilidesign.fr/#person' });
        expect(cours?.['dateModified']).toBe(RELUE_LE);
        expect(JSON.stringify(servie)).not.toMatch(PROMESSES_RETIREES);
        expect(blocDe('FAQPage', langue, page)).toBeUndefined();
      });
    }

    it(`CAT-3 · ${slug} : le nom donné à Google est le titre lu sur la page`, () => {
      const cours = blocDe('Course', 'fr', pageA(cheminDeLaFormation(slug)));

      expect(cours?.['name']).toBe(CONTENUS[slug].titre);
    });

    it(`CAT-3 · ${slug} : titre et description français portent leurs accents`, () => {
      const servie = pageA(cheminDeLaFormation(slug)).locales['fr'];

      for (const texte of [servie?.title, servie?.description, servie?.ogDescription]) {
        expect(texte).toMatch(/[àâçéèêëîïôùû]/i);
      }
    });

    it(`CAT-3 · ${slug} : un fichier modifié sans relecture ne change pas la date`, () => {
      const modifiee = { ...pageA(cheminDeLaFormation(slug)), lastmod: '2027-03-01' };

      expect(blocDe('Course', 'fr', modifiee)?.['dateModified']).toBe(RELUE_LE);
    });
  }

  for (const langue of ['fr', 'en'] as const) {
    it(`CAT-3 · le catalogue (${langue}) liste les trois formations dans l’ordre affiché`, () => {
      const liste = blocDe('ItemList', langue, pageA('/formations'));
      const elements = liste?.['itemListElement'] as readonly {
        readonly position: number;
        readonly item: { readonly url: string };
      }[];

      expect(elements.map(({ position, item }) => [position, item.url])).toEqual(
        FORMATIONS_EN_LIGNE.map(({ slug }, rang) => [
          rang + 1,
          `https://asilidesign.fr/${langue}/formations/${slug}`,
        ]),
      );
    });
  }
});
