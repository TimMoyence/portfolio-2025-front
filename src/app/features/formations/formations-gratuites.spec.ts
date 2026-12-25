import { buildSitemapXml } from '../../../server/seo/seo-builders';
import {
  liensAffiches,
  saisir,
  sectionsRendues,
} from '../../../testing/dom/catalogue/catalogue-des-formations';
import { montagePage } from '../../../testing/page/montage-page';
import { COURS_EN_SEANCE } from '../../core/config/cours-en-seance';
import { ENTREES_DE_FORMATION } from '../../core/config/formations/familles-de-formation';
import { METADONNEES_DU_SITE } from '../../core/seo/site-servi';
import { FormationsListComponent } from './catalogue/formations-list.component';
import { CONTENUS } from './en-ligne/contenus/contenus';

const GRAND_PUBLIC = '/formations/prompt-grand-public';
const DECIDEURS = '/formations/prompt-decideurs';
const DEVELOPPEURS = '/formations/prompt-developpeurs';
const AUTOMATISER = '/formations/automatiser-avec-ia';
const AUDIT = '/formations/audit-seo-diy';
const PROUVER = '/formations/prouver-son-code-avec-une-ia';
const IA_DECIDEURS = '/formations/ia-contredit-ia-decideurs';
const IA_DEVELOPPEURS = '/formations/ia-contredit-ia-developpeurs';

const PARCOURS_GRATUITS = [
  ['Grand public', 2, [GRAND_PUBLIC, AUTOMATISER]],
  ['Décideurs', 3, [DECIDEURS, AUDIT, IA_DECIDEURS]],
  ['Développeurs', 3, [DEVELOPPEURS, PROUVER, IA_DEVELOPPEURS]],
];

describe('CAT-1 · PUB-1 · les formations gratuites ouvrent le catalogue, rangées par public', () => {
  describe('/formations', () => {
    const page = montagePage(FormationsListComponent);
    const racine = (): HTMLElement => page().nativeElement as HTMLElement;
    const sections = (): unknown[] =>
      sectionsRendues(racine()).map(({ titre, nombre, liens }) => [titre, nombre, liens]);

    it('PUB-1 · les trois publics précèdent les trois sections de cours', () => {
      expect(sections().slice(0, 3)).toEqual(PARCOURS_GRATUITS);
      expect(
        sectionsRendues(racine())
          .slice(3)
          .map(({ titre }) => titre),
      ).toEqual(['BTS CG 1re année', 'BTS CG 2e année', 'Bachelor 3']);
    });

    it('CAT-1 · chaque carte gratuite porte le titre de sa page et promet un atelier corrigé', () => {
      const cartes = Array.from(racine().querySelectorAll('.formation')).slice(0, 8);

      expect(cartes.map((carte) => carte.querySelector('h3')?.textContent?.trim())).toEqual([
        CONTENUS['prompt-grand-public'].titre,
        CONTENUS['automatiser-avec-ia'].titre,
        CONTENUS['prompt-decideurs'].titre,
        CONTENUS['audit-seo-diy'].titre,
        CONTENUS['ia-contredit-ia-decideurs'].titre,
        CONTENUS['prompt-developpeurs'].titre,
        CONTENUS['prouver-son-code-avec-une-ia'].titre,
        CONTENUS['ia-contredit-ia-developpeurs'].titre,
      ]);
      expect(cartes.filter((carte) => !/atelier corrigé/i.test(carte.textContent ?? ''))).toEqual(
        [],
      );
    });

    it('CAT-1 · « pause » ne trouve que la formation pour développeurs', () => {
      saisir(page(), 'pause');

      expect(liensAffiches(racine())).toEqual([PROUVER]);
    });

    it('PUB-1 · la carte d’un niveau porte son format', () => {
      const formats = [GRAND_PUBLIC, DECIDEURS, IA_DECIDEURS, DEVELOPPEURS, IA_DEVELOPPEURS].map(
        (lien) =>
          racine().querySelector(`a[href="${lien}"]`)?.closest('.formation')?.textContent ?? '',
      );

      expect(formats.filter((texte) => !texte.includes('Hypothèses + atelier corrigé'))).toEqual(
        [],
      );
    });

    it('PUB-1 · « à lire + atelier corrigé » ne trouve que les trois formations à lire', () => {
      saisir(page(), 'à lire + atelier corrigé');

      expect(liensAffiches(racine())).toEqual([AUTOMATISER, AUDIT, PROUVER]);
    });

    it('PUB-1 · « seo » ne trouve que la formation au référencement', () => {
      saisir(page(), 'seo');

      expect(liensAffiches(racine())).toEqual([AUDIT]);
    });

    it('CAT-1 · PUB-1 · « code » trouve les formations pour développeurs, puis tous les cours', () => {
      saisir(page(), 'code');

      expect(liensAffiches(racine())).toEqual([
        DEVELOPPEURS,
        PROUVER,
        IA_DEVELOPPEURS,
        ...COURS_EN_SEANCE.map((slug) => `/formations/${slug}`),
      ]);
    });

    it('CAT-1 · ni IA solopreneurs ni toolkit dans les cartes', () => {
      expect(racine().innerHTML).not.toMatch(/solopreneurs|toolkit/i);
    });

    it('PUB-1 · ni ancien parcours, ni cas réel promis pour toutes les formations', () => {
      expect(racine().textContent).not.toMatch(
        /Comprendre et décider|Construire et prouver|cas réels/,
      );
    });
  });

  describe('/formations/digitale', () => {
    const page = montagePage(FormationsListComponent, {
      avantRendu: (fixture) => fixture.componentRef.setInput('famille', 'digitale'),
    });

    it('CAT-1 · PUB-1 · la page digitale sert les huit formations, par public', () => {
      expect(
        sectionsRendues(page().nativeElement as HTMLElement).map(({ titre, nombre, liens }) => [
          titre,
          nombre,
          liens,
        ]),
      ).toEqual(PARCOURS_GRATUITS);
    });
  });

  for (const chemin of ['/formations', '/formations/digitale']) {
    it(`PUB-1 · ${chemin} : ni titre ni description ne promet un cas réel partout`, () => {
      const fiche = METADONNEES_DU_SITE.pages.find(({ path }) => path === chemin);
      const textes = Object.values(fiche?.locales ?? {}).flatMap(
        ({ title, description, ogDescription }) => [title, description, ogDescription],
      );

      expect(textes.length).toBe(6);
      expect(textes.filter((texte) => /cas réels|real cases/i.test(texte ?? ''))).toEqual([]);
    });
  }

  it('CAT-1 · PUB-1 · la navigation compte huit formations', () => {
    const digitale = ENTREES_DE_FORMATION.find(({ lien }) => lien === '/formations/digitale');

    expect(digitale?.detail).toContain('8 formations');
  });

  it('CAT-1 · le plan du site ne cite ni IA solopreneurs ni toolkit', () => {
    const plan = buildSitemapXml(METADONNEES_DU_SITE, 'https://asilidesign.fr');

    expect(plan).toContain(PROUVER);
    expect(plan).not.toMatch(/solopreneurs|toolkit/i);
  });
});
