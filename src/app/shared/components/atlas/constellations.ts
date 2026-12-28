import { sommetsDuCiel } from '../cadre/constellation/ciel/ciel';
import { ANNEAU, type Figure } from '../cadre/constellation/ciel/figures';
import { etoilePrincipale } from './horizon';

const NOMS = {
  Aigle: {
    nom: $localize`:@@constellationAigle:constellation de l’Aigle`,
    etoile: $localize`:@@etoileAltair:Altaïr`,
  },
  Bouvier: {
    nom: $localize`:@@constellationBouvier:constellation du Bouvier`,
    etoile: $localize`:@@etoileArcturus:Arcturus`,
  },
  Cassiopée: {
    nom: $localize`:@@constellationCassiopee:constellation de Cassiopée`,
    etoile: $localize`:@@etoileSchedar:Schedar`,
  },
  Cocher: {
    nom: $localize`:@@constellationCocher:constellation du Cocher`,
    etoile: $localize`:@@etoileCapella:Capella`,
  },
  'Couronne boréale': {
    nom: $localize`:@@constellationCouronneBoreale:constellation de la Couronne boréale`,
    etoile: $localize`:@@etoileAlphecca:Alphecca`,
  },
  Cygne: {
    nom: $localize`:@@constellationCygne:constellation du Cygne`,
    etoile: $localize`:@@etoileDeneb:Deneb`,
  },
  Dauphin: {
    nom: $localize`:@@constellationDauphin:constellation du Dauphin`,
    etoile: $localize`:@@etoileRotanev:Rotanev`,
  },
  Gémeaux: {
    nom: $localize`:@@constellationGemeaux:constellation des Gémeaux`,
    etoile: $localize`:@@etoilePollux:Pollux`,
  },
  'Grande Ourse': {
    nom: $localize`:@@constellationGrandeOurse:constellation de la Grande Ourse`,
    etoile: $localize`:@@etoileAlioth:Alioth`,
  },
  Lion: {
    nom: $localize`:@@constellationLion:constellation du Lion`,
    etoile: $localize`:@@etoileRegulus:Régulus`,
  },
  Lyre: {
    nom: $localize`:@@constellationLyre:constellation de la Lyre`,
    etoile: $localize`:@@etoileVega:Véga`,
  },
  Orion: {
    nom: $localize`:@@constellationOrion:constellation d’Orion`,
    etoile: $localize`:@@etoileRigel:Rigel`,
  },
  Persée: {
    nom: $localize`:@@constellationPersee:constellation de Persée`,
    etoile: $localize`:@@etoileMirfak:Mirfak`,
  },
  Taureau: {
    nom: $localize`:@@constellationTaureau:constellation du Taureau`,
    etoile: $localize`:@@etoileAldebaran:Aldébaran`,
  },
} as const;

export type NomDeConstellation = keyof typeof NOMS;

export interface Constellation {
  readonly figure: Figure;
  readonly nom: string;
  readonly etoile: string;
}

export const constellationDe = (cle: NomDeConstellation): Constellation => {
  const figure = ANNEAU.find(({ nom }) => nom === cle);
  if (!figure) throw new Error(`aucune figure pour ${cle}`);
  return { ...NOMS[cle], figure };
};

const CADRE = { left: 0, top: 0, width: 132, height: 84 };

const point = ({ x, y }: { readonly x: number; readonly y: number }): string =>
  `${x.toFixed(1)} ${y.toFixed(1)}`;

export const dessinDe = (figure: Figure) => {
  const sommets = sommetsDuCiel(figure, CADRE);
  return {
    traits: figure.segments
      .map(([de, vers]) => `M${point(sommets[de])}L${point(sommets[vers])}`)
      .join(''),
    etoiles: sommets.map((sommet) => `M${point(sommet)}h0`).join(''),
    principale: `M${point(sommets[figure.etoiles.indexOf(etoilePrincipale(figure))])}h0`,
  };
};
