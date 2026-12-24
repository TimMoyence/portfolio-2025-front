import { constellationDe } from '../../shared/components/atlas/constellations';
import { figureDeLaPage } from '../../shared/components/cadre/constellation/ciel/ciel';
import { ANNEAU } from '../../shared/components/cadre/constellation/ciel/figures';
import { REALISATIONS } from './realisations.data';

const ATTENDUES: Readonly<Record<string, string[]>> = {
  musaium: ['constellation de la Lyre', 'Véga'],
  'gestion-de-chais': ['constellation du Bouvier', 'Arcturus'],
  'maria-naumenko': ['constellation des Gémeaux', 'Pollux'],
  atlanticbike: ['constellation du Cocher', 'Capella'],
  'zenfirst-renta': ['constellation du Taureau', 'Aldébaran'],
  asilidesign: ['constellation d’Orion', 'Rigel'],
  'ifs-academy': ['constellation du Dauphin', 'Rotanev'],
  'morning-brief': ['constellation de l’Aigle', 'Altaïr'],
  'portail-eg': ['constellation de la Grande Ourse', 'Alioth'],
  'schema-atlas': ['constellation du Cygne', 'Deneb'],
  'slide-shot': ['constellation de la Couronne boréale', 'Alphecca'],
  'outillage-claude': ['constellation de Persée', 'Mirfak'],
  'fourmizzz-suite': ['constellation du Lion', 'Régulus'],
};

describe('CIE-2 · une constellation par réalisation', () => {
  it('CIE-2 · chaque réalisation porte sa constellation et l étoile qui la nomme', () => {
    const portees = Object.fromEntries(
      REALISATIONS.map(({ slug, constellation }) => {
        const { nom, etoile } = constellationDe(constellation);
        return [slug, [nom, etoile]];
      }),
    );

    expect(portees).toEqual(ATTENDUES);
  });

  it('CIE-2 · treize réalisations, treize constellations, jamais Cassiopée', () => {
    const portees = new Set<string>(REALISATIONS.map(({ constellation }) => constellation));

    expect(portees.size).toBe(13);
    expect(REALISATIONS).toHaveSize(13);
    expect(portees.has('Cassiopée')).toBeFalse();
  });

  it('CAL-3 · chaque figure du ciel est portée par une page ou par une réalisation', () => {
    const portees = new Set<unknown>([
      ...REALISATIONS.map(({ constellation }) => constellation),
      ...['/offer', '/projets', '/presentation', '/articles'].map(figureDeLaPage),
    ]);

    expect(ANNEAU.map(({ nom }) => nom).filter((nom) => !portees.has(nom))).toEqual([]);
  });

  it('CIE-2 · la figure dessinée est celle de la constellation nommée', () => {
    for (const { constellation } of REALISATIONS) {
      expect(constellationDe(constellation).figure.nom).toBe(constellation);
    }
  });
});
