import { buildSitemapXml } from '../../../server/seo/seo-builders';
import {
  liensAffiches,
  saisir,
  sectionsRendues,
} from '../../../testing/dom/catalogue-des-formations';
import { montagePage } from '../../../testing/page/montage-page';
import { COURS_EN_SEANCE } from '../../core/config/cours-en-seance';
import { ENTREES_DE_FORMATION } from '../../core/config/familles-de-formation';
import { METADONNEES_DU_SITE } from '../../core/seo/site-servi';
import { FormationsListComponent } from './catalogue/formations-list.component';
import { CONTENUS } from './en-ligne/contenus/contenus';

const AUTOMATISER = '/formations/automatiser-avec-ia';
const AUDIT = '/formations/audit-seo-diy';
const PROUVER = '/formations/prouver-son-code-avec-une-ia';

const PARCOURS_GRATUITS = [
  ['Comprendre et décider', 2, [AUTOMATISER, AUDIT]],
  ['Construire et prouver', 1, [PROUVER]],
];

describe('CAT-1 · les formations gratuites ouvrent le catalogue', () => {
  describe('/formations', () => {
    const page = montagePage(FormationsListComponent);
    const racine = (): HTMLElement => page().nativeElement as HTMLElement;
    const sections = (): unknown[] =>
      sectionsRendues(racine()).map(({ titre, nombre, liens }) => [titre, nombre, liens]);

    it('CAT-1 · les deux parcours gratuits précèdent les trois sections de cours', () => {
      expect(sections().slice(0, 2)).toEqual(PARCOURS_GRATUITS);
      expect(
        sectionsRendues(racine())
          .slice(2)
          .map(({ titre }) => titre),
      ).toEqual(['BTS CG 1re année', 'BTS CG 2e année', 'Bachelor 3']);
    });

    it('CAT-1 · chaque carte gratuite porte le titre de sa page et promet un atelier corrigé', () => {
      const cartes = Array.from(racine().querySelectorAll('.formation')).slice(0, 3);

      expect(cartes.map((carte) => carte.querySelector('h3')?.textContent?.trim())).toEqual([
        CONTENUS['automatiser-avec-ia'].titre,
        CONTENUS['audit-seo-diy'].titre,
        CONTENUS['prouver-son-code-avec-une-ia'].titre,
      ]);
      expect(cartes.filter((carte) => !/atelier corrigé/i.test(carte.textContent ?? ''))).toEqual(
        [],
      );
    });

    it('CAT-1 · « pause » ne trouve que la formation pour développeurs', () => {
      saisir(page(), 'pause');

      expect(liensAffiches(racine())).toEqual([PROUVER]);
    });

    it('CAT-1 · « code » trouve la formation pour développeurs, puis tous les cours', () => {
      saisir(page(), 'code');

      expect(liensAffiches(racine())).toEqual([
        PROUVER,
        ...COURS_EN_SEANCE.map((slug) => `/formations/${slug}`),
      ]);
    });

    it('CAT-1 · ni IA solopreneurs ni toolkit dans les cartes', () => {
      expect(racine().innerHTML).not.toMatch(/solopreneurs|toolkit/i);
    });
  });

  describe('/formations/digitale', () => {
    const page = montagePage(FormationsListComponent, {
      avantRendu: (fixture) => fixture.componentRef.setInput('famille', 'digitale'),
    });

    it('CAT-1 · la page digitale sert les trois formations, dans leurs deux parcours', () => {
      expect(
        sectionsRendues(page().nativeElement as HTMLElement).map(({ titre, nombre, liens }) => [
          titre,
          nombre,
          liens,
        ]),
      ).toEqual(PARCOURS_GRATUITS);
    });
  });

  it('CAT-1 · la navigation compte trois formations', () => {
    const digitale = ENTREES_DE_FORMATION.find(({ lien }) => lien === '/formations/digitale');

    expect(digitale?.detail).toContain('3 formations');
  });

  it('CAT-1 · le plan du site ne cite ni IA solopreneurs ni toolkit', () => {
    const plan = buildSitemapXml(METADONNEES_DU_SITE, 'https://asilidesign.fr');

    expect(plan).toContain(PROUVER);
    expect(plan).not.toMatch(/solopreneurs|toolkit/i);
  });
});
