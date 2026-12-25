import { texteDe } from '../../../../../testing/texte/textes-dom';
import {
  liensAffiches,
  pucesRendues,
  saisir,
  sectionsRendues,
} from '../../../../../testing/dom/catalogue/catalogue-des-formations';
import { catalogueRoute } from '../../../../../testing/dom/catalogue/catalogue-route';
import { montagePage } from '../../../../../testing/page/montage-page';
import { COLLEE_EN_FRANCAIS, fautes } from '../../../../../testing/texte/typographie';
import { METADONNEES_DU_SITE } from '../../../../core/seo/site-servi';
import { FormationsListComponent } from '../formations-list.component';
import { FORMATIONS } from '../formations-list.data';

const B1_01 = '/formations/b1-01-proportions-pourcentages';
const B1_02 = '/formations/b1-02-evolutions-coefficients-indices';
const B1_03 = '/formations/b1-03-tcd-serie-une-variable';
const B2_01 = '/formations/b2-01-traitement-information-chiffree';
const B2_05 = '/formations/b2-05-mathematiques-financieres';
const B3_02 = '/formations/b3-02-formules-et-ia-analyste';
const AUTOMATISER = '/formations/automatiser-avec-ia';
const AUDIT = '/formations/audit-seo-diy';
const PROUVER = '/formations/prouver-son-code-avec-une-ia';
const IA_DECIDEURS = '/formations/ia-contredit-ia-decideurs';
const IA_DEVELOPPEURS = '/formations/ia-contredit-ia-developpeurs';

describe('CAT-03 · recherche dans le catalogue', () => {
  const page = montagePage(FormationsListComponent);
  const racine = (): HTMLElement => page().nativeElement as HTMLElement;
  const statut = (): string => texteDe(racine().querySelector('[role="status"]'));

  it('CAT-03 · garde les seules cartes qui contiennent le texte et masque les sections vides', () => {
    saisir(page(), 'amortissement');

    expect(
      sectionsRendues(racine()).map(({ titre, nombre, liens }) => [titre, nombre, liens]),
    ).toEqual([['BTS CG 2e année', 1, [B2_05]]]);
  });

  it('CAT-03 · ignore la casse, les accents et les espaces de bord', () => {
    saisir(page(), '  ÉVOLUTIONS ');
    const enCapitales = liensAffiches(racine());
    saisir(page(), 'evolutions');

    expect(enCapitales).toEqual([B1_02, B2_01]);
    expect(liensAffiches(racine())).toEqual([B1_02, B2_01]);
  });

  it('CAT-03 · tient l apostrophe droite et l apostrophe typographique pour la même', () => {
    saisir(page(), "l'information");
    const droite = liensAffiches(racine());
    saisir(page(), 'l’ia');
    const typographique = liensAffiches(racine());
    saisir(page(), "l'ia");

    expect(droite).toEqual([B2_01]);
    expect(typographique).toEqual([IA_DECIDEURS, PROUVER, IA_DEVELOPPEURS, B3_02]);
    expect(liensAffiches(racine())).toEqual(typographique);
  });

  it('CAT-03 · réduit les espaces internes de la saisie à un seul', () => {
    saisir(page(), 'taux   de  marge');

    expect(liensAffiches(racine())).toEqual([B1_01, B1_03]);
  });

  it('CAT-03 · cherche aussi dans les valeurs meta et le prix, jamais dans les clés meta', () => {
    saisir(page(), 'à lire + atelier corrigé');
    const valeurMeta = liensAffiches(racine());
    saisir(page(), 'gratuit');
    const prix = liensAffiches(racine());
    saisir(page(), 'durée');

    expect(valeurMeta).toEqual([AUTOMATISER, AUDIT, PROUVER]);
    expect(prix.length).toBe(FORMATIONS.length);
    expect(liensAffiches(racine())).toEqual([]);
  });

  it('CAT-03 · rend tout le catalogue pour une saisie vide ou faite d espaces', () => {
    saisir(page(), 'amortissement');
    saisir(page(), '   ');

    expect(liensAffiches(racine()).length).toBe(FORMATIONS.length);
  });

  it('CAT-03 · fait suivre la recherche aux nombres des titres, des puces et de « Toutes »', () => {
    saisir(page(), "l'ia");

    expect(pucesRendues(racine()).map(({ libelle, nombre }) => [libelle, nombre])).toEqual([
      ['Toutes', 4],
      ['Grand public', 0],
      ['Décideurs', 1],
      ['Développeurs', 2],
      ['BTS CG 1re année', 0],
      ['BTS CG 2e année', 0],
      ['Bachelor 3', 1],
    ]);
    expect(sectionsRendues(racine()).map(({ titre, nombre }) => [titre, nombre])).toEqual([
      ['Décideurs', 1],
      ['Développeurs', 2],
      ['Bachelor 3', 1],
    ]);
  });

  it('CAT-03 · dit dans une zone de statut le nombre de formations affichées, accordé', () => {
    const auChargement = statut();
    saisir(page(), 'amortissement');

    expect(auChargement).toBe(`${FORMATIONS.length} formations`);
    expect(statut()).toBe('1 formation');
  });
});

describe('CTG-2 · la recherche suit ce que la carte montre', () => {
  const page = montagePage(FormationsListComponent);
  const racine = (): HTMLElement => page().nativeElement as HTMLElement;
  const programme = (): HTMLDetailsElement =>
    racine().querySelector<HTMLDetailsElement>('.formation--live details')!;

  it('programme refermé, puis autre recherche → la même carte rouvre son programme', () => {
    saisir(page(), 'amortissement');
    expect(programme().open).toBeTrue();
    programme().open = false;
    saisir(page(), 'VPM');

    expect(liensAffiches(racine())).toEqual([B2_05]);
    expect(programme().open).toBeTrue();
  });

  it('programme refermé, recherche inchangée → il reste fermé', () => {
    saisir(page(), 'amortissement');
    programme().open = false;
    saisir(page(), 'amortissement ');

    expect(programme().open).toBeFalse();
  });

  it('« interactif B2-07 », à cheval sur le badge et le titre → aucune carte', () => {
    saisir(page(), 'interactif B2-07');

    expect(liensAffiches(racine())).toEqual([]);
  });

  for (const [cherche, lien] of [
    ['six habitudes', '/formations/prompt-grand-public'],
    ['2 930', AUDIT],
  ] as const) {
    it(`« ${cherche} », écrit sur un schéma → sa carte`, () => {
      saisir(page(), cherche);

      expect(liensAffiches(racine())).toEqual([lien]);
    });
  }
});

describe('CAT-1 · le nom d’un assistant trouve les formations à hypothèses', () => {
  const page = montagePage(FormationsListComponent);
  const A_HYPOTHESES = [
    '/formations/prompt-grand-public',
    '/formations/prompt-decideurs',
    IA_DECIDEURS,
    '/formations/prompt-developpeurs',
    IA_DEVELOPPEURS,
  ];

  for (const assistant of ['ChatGPT', 'chatgpt', 'Claude', 'Copilot', 'Mistral', 'Gemini']) {
    it(`« ${assistant} » → exactement les formations à hypothèses`, () => {
      saisir(page(), assistant);

      expect(liensAffiches(page().nativeElement as HTMLElement)).toEqual(A_HYPOTHESES);
    });
  }
});

describe('CAT-4 · le catalogue en français garde ses insécables', () => {
  const CATALOGUES = ['/formations', '/formations/digitale', '/formations/cours'];

  for (const chemin of CATALOGUES) {
    it(`${chemin} : aucune espace simple avant « : ; ? ! », aucun guillemet collé`, async () => {
      const catalogue = await catalogueRoute();
      await catalogue.ouvrir(chemin);

      expect(fautes(catalogue.racine().textContent ?? '', COLLEE_EN_FRANCAIS)).toEqual([]);
    });

    it(`${chemin} : ses métadonnées françaises aussi`, () => {
      const page = METADONNEES_DU_SITE.pages.find(({ path }) => path === chemin);

      expect(page).toBeDefined();
      expect(fautes(JSON.stringify(page?.locales['fr']), COLLEE_EN_FRANCAIS)).toEqual([]);
    });
  }

  it('recherche sans résultat : le message cite le texte entre guillemets insécables', async () => {
    const catalogue = await catalogueRoute();
    await catalogue.ouvrir('/formations');
    saisir(catalogue.fixture, 'zzz');

    expect(fautes(catalogue.racine().textContent ?? '', COLLEE_EN_FRANCAIS)).toEqual([]);
  });
});
