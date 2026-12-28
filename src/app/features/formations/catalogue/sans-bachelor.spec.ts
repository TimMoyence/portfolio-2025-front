import coursServis from '../../../../../contrat/cours-servis.gen.json';
import {
  liensAffiches,
  pucesRendues,
} from '../../../../testing/dom/catalogue/catalogue-des-formations';
import { catalogueRoute } from '../../../../testing/dom/catalogue/catalogue-route';
import { resolveRedirect } from '../../../../server/rendu/redirects';
import { ENTREES_DE_FORMATION } from '../../../core/config/formations/familles-de-formation';
import { METADONNEES_DU_SITE } from '../../../core/seo/site-servi';
import { BESOINS } from '../../../shared/offre/besoins';
import { FORMATIONS } from './formations-list.data';

const ANCIENNES_ADRESSES = [
  '/formations/b3-01-donnee-brute-decision',
  '/formations/b3-02-formules-et-ia-analyste',
  '/formations/b3-03-traitement-de-texte',
  '/formations/b3-04-publipostage',
];

describe('B3F-1 · plus de Bachelor au catalogue', () => {
  it('aucune carte B3, et aucun cours B3 dans le contrat servi', () => {
    expect(FORMATIONS.map(({ link }) => link).filter((lien) => /\/b3-/.test(lien))).toEqual([]);
    expect(coursServis.map(({ slug }) => slug).filter((slug) => slug.startsWith('b3'))).toEqual([]);
  });

  for (const chemin of ['/formations', '/formations/cours', '/formations?public=bachelor-3']) {
    it(`${chemin} → jamais « Bachelor », toutes les cartes de la page`, async () => {
      const catalogue = await catalogueRoute();
      await catalogue.ouvrir(chemin);
      const puces = pucesRendues(catalogue.racine());

      expect(catalogue.racine().textContent).not.toContain('Bachelor');
      expect(puces.filter(({ pressee }) => pressee).map(({ libelle }) => libelle)).toEqual([
        'Toutes',
      ]);
      expect(liensAffiches(catalogue.racine()).length).toBe(puces[0].nombre);
      expect(puces[0].nombre).toBeGreaterThan(0);
    });
  }

  for (const adresse of ANCIENNES_ADRESSES) {
    it(`${adresse} → les cours, en une fois, dans la langue demandée`, () => {
      expect(['', '/fr', '/en'].map((langue) => resolveRedirect(`${langue}${adresse}`))).toEqual([
        '/fr/formations/cours',
        '/fr/formations/cours',
        '/en/formations/cours',
      ]);
      expect(resolveRedirect(`/fr${adresse}/`)).toBe('/fr/formations/cours');
    });
  }

  it('un cours du BTS garde son adresse', () => {
    expect(
      resolveRedirect('/fr/formations/b2-08-derivees-composees-fonctions-economiques'),
    ).toBeNull();
    expect(resolveRedirect('/fr/formations/cours')).toBeNull();
  });

  it('menu → « BTS CG, en séance · 21 cours »', () => {
    expect(ENTREES_DE_FORMATION.find(({ lien }) => lien === '/formations/cours')?.detail).toBe(
      'BTS CG, en séance · 21 cours',
    );
  });

  it('contact → « Un cours BTS »', () => {
    expect(BESOINS.find(({ id }) => id === 'cours')?.libelle).toBe('Un cours BTS');
  });

  it('métadonnées → ni « Bachelor » ni page B3, dans aucune langue', () => {
    expect(JSON.stringify(METADONNEES_DU_SITE)).not.toMatch(/bachelor|\/b3-/i);
  });
});
