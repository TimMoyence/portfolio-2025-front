import {
  cliquerLaPuce,
  liensAffiches,
  pucesRendues,
  saisir,
  SECTIONS_ATTENDUES,
  SECTIONS_DES_COURS,
  sectionsRendues,
} from '../../../../../testing/dom/catalogue/catalogue-des-formations';
import {
  catalogueRoute,
  type CatalogueRoute,
} from '../../../../../testing/dom/catalogue/catalogue-route';
import { montagePage } from '../../../../../testing/page/montage-page';
import { FormationsListComponent } from '../formations-list.component';

const AUDIT_SEO = '/formations/audit-seo-diy';

describe('CAT-04 · puces de parcours', () => {
  const page = montagePage(FormationsListComponent);
  const racine = (): HTMLElement => page().nativeElement as HTMLElement;
  const pressees = (): readonly string[] =>
    pucesRendues(racine())
      .filter(({ pressee }) => pressee)
      .map(({ libelle }) => libelle);
  const titres = (): readonly string[] => sectionsRendues(racine()).map(({ titre }) => titre);

  it('CAT-04 · annonce « Toutes » pressée à l ouverture', () => {
    expect(pressees()).toEqual(['Toutes']);
    expect(pucesRendues(racine()).length).toBe(SECTIONS_ATTENDUES.length + 1);
  });

  it('CAT-04 · ne garde que la section de la puce choisie, et l annonce pressée', () => {
    cliquerLaPuce(page(), 'Bachelor 3');

    expect(titres()).toEqual(['Bachelor 3']);
    expect(pressees()).toEqual(['Bachelor 3']);
  });

  it('CAT-04 · rend toutes les sections quand on revient sur « Toutes »', () => {
    cliquerLaPuce(page(), 'Bachelor 3');
    cliquerLaPuce(page(), 'Toutes');

    expect(titres()).toEqual(SECTIONS_ATTENDUES.map(([titre]) => titre));
    expect(pressees()).toEqual(['Toutes']);
  });

  it('CAT-04 · remet « Toutes » à toute frappe dans la recherche', () => {
    cliquerLaPuce(page(), 'BTS CG 1re année');
    saisir(page(), 'seo');

    expect(sectionsRendues(racine()).map(({ titre, liens }) => [titre, liens])).toEqual([
      ['Décideurs', [AUDIT_SEO]],
    ]);
    expect(pressees()).toEqual(['Toutes']);
  });

  it('CAT-04 · désactive une puce dont le nombre vaut zéro, et elle seule', () => {
    saisir(page(), 'seo');

    expect(
      pucesRendues(racine()).map(({ libelle, nombre, desactivee }) => [
        libelle,
        nombre,
        desactivee,
      ]),
    ).toEqual([
      ['Toutes', 1, false],
      ['Grand public', 0, true],
      ['Décideurs', 1, false],
      ['Développeurs', 0, true],
      ['BTS CG 1re année', 0, true],
      ['BTS CG 2e année', 0, true],
      ['Bachelor 3', 0, true],
    ]);
  });
});

describe('CAT-2 · le filtre vit dans l’adresse', () => {
  const DECIDEURS = [
    '/formations/prompt-decideurs',
    '/formations/audit-seo-diy',
    '/formations/ia-contredit-ia-decideurs',
  ];
  const DEVELOPPEURS = [
    '/formations/prompt-developpeurs',
    '/formations/prouver-son-code-avec-une-ia',
    '/formations/ia-contredit-ia-developpeurs',
  ];
  let catalogue: CatalogueRoute;
  const pressees = (): readonly string[] =>
    pucesRendues(catalogue.racine())
      .filter(({ pressee }) => pressee)
      .map(({ libelle }) => libelle);
  const voitLesDecideurs = (): void => {
    expect(pressees()).toEqual(['Décideurs']);
    expect(liensAffiches(catalogue.racine())).toEqual(DECIDEURS);
  };

  beforeEach(async () => {
    catalogue = await catalogueRoute();
  });

  it('clic « Décideurs » → ?public=decideurs, sans navigation du routeur', async () => {
    await catalogue.ouvrir('/formations');
    const avant = catalogue.nombreDeNavigations();
    cliquerLaPuce(catalogue.fixture, 'Décideurs');

    expect(catalogue.adresse()).toBe('/formations?public=decideurs');
    expect(catalogue.navigationsDepuis(avant)).toEqual([]);
  });

  it('clic « Décideurs » puis un lien vers /formations → /formations, « Toutes », toutes les sections', async () => {
    await catalogue.ouvrir('/formations');
    cliquerLaPuce(catalogue.fixture, 'Décideurs');
    await catalogue.ouvrir('/formations');

    expect(catalogue.adresse()).toBe('/formations');
    expect(pressees()).toEqual(['Toutes']);
    expect(sectionsRendues(catalogue.racine()).length).toBe(SECTIONS_ATTENDUES.length);
  });

  it('ouvrir /formations?public=decideurs → « Décideurs » choisie, ses seules cartes', async () => {
    await catalogue.ouvrir('/formations?public=decideurs');

    voitLesDecideurs();
  });

  it('clic « Toutes » → /formations', async () => {
    await catalogue.ouvrir('/formations?public=decideurs');
    cliquerLaPuce(catalogue.fixture, 'Toutes');

    expect(catalogue.adresse()).toBe('/formations');
    expect(pressees()).toEqual(['Toutes']);
  });

  it('/formations/digitale?public=developpeurs → seules les cartes développeurs', async () => {
    await catalogue.ouvrir('/formations/digitale?public=developpeurs');

    expect(liensAffiches(catalogue.racine())).toEqual(DEVELOPPEURS);
  });

  it('retour depuis une formation → le filtre choisi revient', async () => {
    await catalogue.ouvrir('/formations');
    for (const puce of ['Développeurs', 'Grand public', 'Décideurs']) {
      cliquerLaPuce(catalogue.fixture, puce);
    }
    await catalogue.ouvrir('/formations/prompt-decideurs');
    await catalogue.retour();

    expect(catalogue.adresse()).toBe('/formations?public=decideurs');
    voitLesDecideurs();
  });

  it('une saisie retire ?public', async () => {
    await catalogue.ouvrir('/formations?public=decideurs');
    saisir(catalogue.fixture, 'seo');

    expect(catalogue.adresse()).toBe('/formations');
  });

  for (const requete of ['inconnu', 'Decideurs', 'decideurs&public=developpeurs', '']) {
    it(`?public=${requete} → « Toutes », toutes les cartes, adresse inchangée`, async () => {
      await catalogue.ouvrir(`/formations?public=${requete}`);

      expect(pressees()).toEqual(['Toutes']);
      expect(sectionsRendues(catalogue.racine()).length).toBe(SECTIONS_ATTENDUES.length);
      expect(catalogue.adresse()).toBe(`/formations?public=${requete}`);
    });
  }

  it('/formations/cours?public=decideurs → toutes les cartes cours', async () => {
    await catalogue.ouvrir('/formations/cours?public=decideurs');

    expect(sectionsRendues(catalogue.racine()).map(({ titre }) => titre)).toEqual(
      SECTIONS_DES_COURS.map(([titre]) => titre),
    );
  });

  it('formation, lien « Toutes les formations » → /formations', async () => {
    await catalogue.ouvrir('/formations/prompt-decideurs');
    const retour = [...catalogue.racine().querySelectorAll('a')].find(
      (lien) => lien.textContent?.replace('←', '').trim() === 'Toutes les formations',
    );

    expect(retour?.getAttribute('href')).toBe('/formations');
  });
});
