import { ANNEAU, type Etoile } from '../cadre/constellation/ciel/figures';
import { estLevee, etoilePrincipale, hauteurSurBordeaux, rangerLeCiel } from './horizon';

const JANVIER = new Date('2027-01-15T21:00Z');
const JUILLET = new Date('2027-07-15T21:00Z');

const figure = (nom: string) => {
  const trouvee = ANNEAU.find((candidate) => candidate.nom === nom);
  if (!trouvee) throw new Error(`figure inconnue : ${nom}`);
  return trouvee;
};

const principale = (nom: string): Etoile => etoilePrincipale(figure(nom));

describe('CIE-1 · la hauteur est celle du ciel de Bordeaux', () => {
  for (const [instant, nom, attendue] of [
    [JANVIER, 'Orion', 36.3],
    [JUILLET, 'Lyre', 66],
    [JUILLET, 'Orion', -52.2],
    [JANVIER, 'Lyre', -2.2],
  ] as const) {
    it(`CIE-1 · ${nom}, ${instant.toISOString()} → ${attendue}°`, () => {
      const hauteur = hauteurSurBordeaux(principale(nom), instant);

      expect(Math.abs(hauteur - attendue)).toBeLessThanOrEqual(0.5);
      expect(estLevee(hauteur)).toBe(attendue > 0);
    });
  }

  it('CIE-1 · hauteur 0 → sous l horizon, un rien au-dessus → levée', () => {
    expect([estLevee(0), estLevee(0.001), estLevee(-0.001)]).toEqual([false, true, false]);
  });

  it('CIE-1 · le 15 juillet à 21 h UTC, aucune étoile d Orion n est levée', () => {
    const levees = figure('Orion').etoiles.filter((etoile) =>
      estLevee(hauteurSurBordeaux(etoile, JUILLET)),
    );

    expect(levees).toEqual([]);
  });

  it('CIE-1 · le même instant écrit à l heure de Tokyo ou de Paris donne la même hauteur', () => {
    const lyre = principale('Lyre');
    const hauteurs = ['2027-07-16T06:00+09:00', '2027-07-15T23:00+02:00'].map((instant) =>
      hauteurSurBordeaux(lyre, new Date(instant)),
    );

    expect(hauteurs).toEqual([
      hauteurSurBordeaux(lyre, JUILLET),
      hauteurSurBordeaux(lyre, JUILLET),
    ]);
  });

  it('CIE-1 · l étoile principale est la plus brillante de la figure', () => {
    for (const { etoiles } of ANNEAU) {
      const [, , magnitude] = etoilePrincipale({ nom: '', etoiles, segments: [] });
      expect(magnitude).toBe(Math.min(...etoiles.map(([, , eclat]) => eclat)));
    }
  });
});

describe('PEC-1 · les constellations se rangent autour du titre, puis sur toute la largeur', () => {
  const autourDuTitre = { premierRang: 2, rangeesReduites: 2 };

  it('PEC-1 · deux rangées à droite du titre, la troisième pleine', () => {
    const { places, rangSuivant } = rangerLeCiel([6, 6, 4, 4, 4, 6, 6, 6, 6], autourDuTitre);

    expect(places.map(({ rang, colonne }) => [rang, colonne])).toEqual([
      [2, 13],
      [2, 19],
      [3, 13],
      [3, 17],
      [3, 21],
      [4, 1],
      [4, 7],
      [4, 13],
      [4, 19],
    ]);
    expect(rangSuivant).toBe(5);
  });

  it('PEC-1 · une rangée incomplète répartit son vide, sans dépasser la grille', () => {
    const { places } = rangerLeCiel([4, 4], { premierRang: 7, rangeesReduites: 0 });

    expect(places).toEqual([
      { rang: 7, colonne: 5, etendue: 4 },
      { rang: 7, colonne: 17, etendue: 4 },
    ]);
  });

  it('PEC-1 · une seule levée, ou aucune couchée : l horizon garde sa place sous le titre', () => {
    expect(rangerLeCiel([6], autourDuTitre).rangSuivant).toBe(4);
    expect(rangerLeCiel([], { premierRang: 7, rangeesReduites: 0 }).places).toEqual([]);
  });
});
