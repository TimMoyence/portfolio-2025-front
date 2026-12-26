import {
  cheminDeLaFormation,
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../app/core/config/formations/formations-en-ligne';
import { type BlocJsonLd, jsonLdDeLaPage } from '../../app/core/seo/json-ld';
import type { SeoPageEntry } from '../../app/core/seo/seo-metadata.model';
import { METADONNEES_DU_SITE } from '../../app/core/seo/site-servi';
import { FORMATIONS } from '../../app/features/formations/catalogue/formations-list.data';
import { CONTENUS } from '../../app/features/formations/en-ligne/contenus/contenus';
import { formationMontee } from '../../testing/formations/formation-montee';
import { NIVEAUX_DU_PROMPT } from '../../testing/formations/hypotheses-montees';
import { devoileUnResultat } from '../../testing/formations/resultats-devoiles';
import { texteDe } from '../../testing/texte/textes-dom';

const RELUE_LE: Readonly<Record<SlugDeFormation, string>> = {
  'prompt-grand-public': '2026-12-20',
  'automatiser-avec-ia': '2026-12-26',
  'prompt-decideurs': '2026-12-20',
  'audit-seo-diy': '2026-12-26',
  'prompt-developpeurs': '2026-12-20',
  'prouver-son-code-avec-une-ia': '2026-12-26',
  'ia-contredit-ia-decideurs': '2026-12-21',
  'ia-contredit-ia-developpeurs': '2026-12-21',
};

const ORDRE_DES_CARTES: readonly SlugDeFormation[] = [
  'prompt-grand-public',
  'automatiser-avec-ia',
  'prompt-decideurs',
  'audit-seo-diy',
  'ia-contredit-ia-decideurs',
  'prompt-developpeurs',
  'prouver-son-code-avec-une-ia',
  'ia-contredit-ia-developpeurs',
];

const DUREES = [
  ['prompt-grand-public', 25],
  ['prompt-decideurs', 25],
  ['prompt-developpeurs', 20],
  ['ia-contredit-ia-decideurs', 20],
  ['ia-contredit-ia-developpeurs', 20],
  ['automatiser-avec-ia', 30],
  ['audit-seo-diy', 25],
  ['prouver-son-code-avec-une-ia', 35],
] as const;

const PROMESSES_RETIREES =
  /testes en conditions reelles|tested in real conditions|21 slides|midjourney|solopreneurs/i;

const pageA = (chemin: string): SeoPageEntry => {
  const page = METADONNEES_DU_SITE.pages.find(({ path }) => path === chemin);
  expect(page).withContext(`page ${chemin}`).toBeDefined();
  return page ?? METADONNEES_DU_SITE.pages[0];
};

const blocDe = (
  type: string,
  langue: string,
  page: SeoPageEntry,
): Record<string, unknown> | undefined =>
  jsonLdDeLaPage(METADONNEES_DU_SITE, langue, page).find(
    (bloc: BlocJsonLd) => bloc['@type'] === type,
  );

describe('CAT-3 · SEO-1 · ce que Google reçoit des formations gratuites', () => {
  for (const { slug } of FORMATIONS_EN_LIGNE) {
    for (const langue of ['fr', 'en'] as const) {
      it(`CAT-3 · ${slug} (${langue}) : titre, description, personne du site et date de relecture`, () => {
        const page = pageA(cheminDeLaFormation(slug));
        const servie = page.locales[langue];
        const cours = blocDe('Course', langue, page);

        expect(servie?.title).toBeTruthy();
        expect(servie?.description).toBeTruthy();
        expect(cours?.['author']).toEqual({ '@id': 'https://asilidesign.fr/#person' });
        expect(cours?.['dateModified']).toBe(RELUE_LE[slug]);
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

      expect(blocDe('Course', 'fr', modifiee)?.['dateModified']).toBe(RELUE_LE[slug]);
    });
  }

  for (const [slug, minutes] of DUREES) {
    it(`SEO-1 · ${slug} : ${minutes} min dans l’en-tête, la carte, la description et le JSON-LD`, () => {
      const page = pageA(cheminDeLaFormation(slug));
      const carte = FORMATIONS.find(({ link }) => link === cheminDeLaFormation(slug));

      expect(texteDe(formationMontee(slug).querySelector('.formation__signature'))).toContain(
        `${minutes} min`,
      );
      expect(carte?.duree).toBe(`${minutes} min`);
      expect(page.locales['fr']?.description).toContain(`${minutes} minutes`);
      expect(page.locales['en']?.description).toContain(`${minutes}-minute`);
      for (const langue of ['fr', 'en']) {
        expect(blocDe('Course', langue, page)?.['timeRequired']).toBe(`PT${minutes}M`);
      }
    });
  }

  for (const langue of ['fr', 'en'] as const) {
    it(`SEO-1 · les trois niveaux (${langue}) : titres et descriptions distincts, sans résultat dévoilé`, () => {
      const servies = NIVEAUX_DU_PROMPT.map((slug) => pageA(cheminDeLaFormation(slug)));
      const locales = servies.map((page) => page.locales[langue]);

      expect(new Set(locales.map((servie) => servie?.title)).size).toBe(3);
      expect(new Set(locales.map((servie) => servie?.description)).size).toBe(3);
      for (const [rang, servie] of locales.entries()) {
        const enseigne = blocDe('Course', langue, servies[rang])?.['teaches'];

        expect(enseigne).withContext(NIVEAUX_DU_PROMPT[rang]).toBeDefined();
        expect(devoileUnResultat(JSON.stringify([servie, enseigne]))).toBe(false);
      }
    });

    it(`TRQ-1 · le catalogue (${langue}) décrit chaque formation comme sa propre page`, () => {
      const liste = blocDe('ItemList', langue, pageA('/formations'));
      const elements = liste?.['itemListElement'] as readonly {
        readonly item: { readonly description: string };
      }[];

      expect(elements.map(({ item }) => item.description)).toEqual(
        ORDRE_DES_CARTES.map(
          (slug) => pageA(cheminDeLaFormation(slug)).locales[langue]?.description ?? '',
        ),
      );
    });

    it(`CAT-3 · SEO-1 · le catalogue (${langue}) liste les six formations dans l’ordre affiché`, () => {
      const liste = blocDe('ItemList', langue, pageA('/formations'));
      const elements = liste?.['itemListElement'] as readonly {
        readonly position: number;
        readonly item: { readonly url: string };
      }[];

      expect(elements.map(({ position, item }) => [position, item.url])).toEqual(
        ORDRE_DES_CARTES.map((slug, rang) => [
          rang + 1,
          `https://asilidesign.fr/${langue}/formations/${slug}`,
        ]),
      );
    });
  }
});
