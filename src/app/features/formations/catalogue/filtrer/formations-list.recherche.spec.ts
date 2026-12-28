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
const IA_DECIDEURS = '/formations/ia-contredit-ia-decideurs';
const IA_DEVELOPPEURS = '/formations/ia-contredit-ia-developpeurs';

describe('CAT-03 · recherche dans le catalogue', () => {
  const page = montagePage(FormationsListComponent);
  const racine = (): HTMLElement => page().nativeElement as HTMLElement;
  const statut = (): string => texteDe(racine().querySelector('[role="status"]'));

  it('CAT-03 · garde les seules cartes qui contiennent le texte et masque les sections vides', () => {
    saisir(page(), 'valeur acquise');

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
    expect(typographique).toEqual([IA_DECIDEURS, IA_DEVELOPPEURS]);
    expect(liensAffiches(racine())).toEqual(typographique);
  });

  it('CAT-03 · réduit les espaces internes de la saisie à un seul', () => {
    saisir(page(), 'taux   de  marge');

    expect(liensAffiches(racine())).toEqual([B1_01, B1_03]);
  });

  it('CAT-03 · ne trouve pas un mot que la carte n’écrit pas', () => {
    saisir(page(), 'durée');

    expect(liensAffiches(racine())).toEqual([]);
  });

  it('CAT-03 · rend tout le catalogue pour une saisie vide ou faite d espaces', () => {
    saisir(page(), 'valeur acquise');
    saisir(page(), '   ');

    expect(liensAffiches(racine()).length).toBe(FORMATIONS.length);
  });

  it('CAT-03 · fait suivre la recherche aux nombres des titres, des puces et de « Toutes »', () => {
    saisir(page(), "l'ia");

    expect(pucesRendues(racine()).map(({ libelle, nombre }) => [libelle, nombre])).toEqual([
      ['Toutes', 2],
      ['Grand public', 0],
      ['Décideurs', 1],
      ['Développeurs', 1],
      ['BTS CG 1re année', 0],
      ['BTS CG 2e année', 0],
    ]);
    expect(sectionsRendues(racine()).map(({ titre, nombre }) => [titre, nombre])).toEqual([
      ['Décideurs', 1],
      ['Développeurs', 1],
    ]);
  });

  it('CAT-03 · dit dans une zone de statut le nombre de formations affichées, accordé', () => {
    const auChargement = statut();
    saisir(page(), 'valeur acquise');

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
    saisir(page(), 'valeur acquise');
    expect(programme().open).toBeTrue();
    programme().open = false;
    saisir(page(), 'VPM');

    expect(liensAffiches(racine())).toEqual([B2_05]);
    expect(programme().open).toBeTrue();
  });

  it('programme refermé, recherche inchangée → il reste fermé', () => {
    saisir(page(), 'valeur acquise');
    programme().open = false;
    saisir(page(), 'valeur acquise ');

    expect(programme().open).toBeFalse();
  });

  it('« sommet 2 h », à cheval sur le titre et la durée → aucune carte', () => {
    saisir(page(), 'sommet 2 h');

    expect(liensAffiches(racine())).toEqual([]);
  });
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
