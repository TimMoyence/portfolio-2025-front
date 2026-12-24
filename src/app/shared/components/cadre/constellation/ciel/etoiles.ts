import { dureeDuFondu, fondre, fondreLesPartants, rapprocher } from '../champ';
import type { Sommet } from './ciel';
import { ANNEAU } from './figures';
import type { Marque } from './marques';

export interface EtoileDuCiel {
  x: number;
  y: number;
  rayon: number;
  opacite: number;
  cible: number;
}

export interface Ciel {
  figure: number | undefined;
  section: string | undefined;
  places: readonly Sommet[];
  etoiles: EtoileDuCiel[];
  partantes: EtoileDuCiel[];
  enVol: boolean;
  trace: number;
  temps: number;
}

const OPACITE_DES_TRAITS = 0.5;
const PART_DE_LA_MONTEE = 1 / 3;
const DEMI_TRAIT = 0.7;
const RAYONS_DU_HALO = 5.5;
const SCINTILLEMENT = 0.08;
const CADENCE_DU_SCINTILLEMENT = 1.6;
const ANGLE_D_OR = Math.PI * (3 - Math.sqrt(5));
const DUREE_DU_TRACE = 1.5;

export const cielVide = (): Ciel => ({
  figure: undefined,
  section: undefined,
  places: [],
  etoiles: [],
  partantes: [],
  enVol: false,
  trace: 0,
  temps: 0,
});

const changerDeFigure = (ciel: Ciel, figure: number | undefined, sommets: readonly Sommet[]) => {
  const partantes = ciel.etoiles.slice(sommets.length);
  for (const etoile of partantes) etoile.cible = 0;
  ciel.partantes.push(...partantes);
  ciel.etoiles = [
    ...ciel.etoiles.slice(0, sommets.length),
    ...sommets
      .slice(ciel.etoiles.length)
      .map(({ x, y, rayon }) => ({ x, y, rayon, opacite: 0, cible: 1 })),
  ];
  ciel.figure = figure;
  ciel.trace = 0;
};

const poserLaFigure = (ciel: Ciel, figure: number, sommets: readonly Sommet[]) => {
  changerDeFigure(ciel, undefined, []);
  ciel.etoiles = sommets.map(({ x, y, rayon }) => ({ x, y, rayon, opacite: 1, cible: 1 }));
  ciel.figure = figure;
  ciel.trace = 1;
};

export interface Place {
  readonly figure: number;
  readonly section: string;
  readonly enVol?: boolean;
}

export const suivreLeCiel = (
  ciel: Ciel,
  place: Place | undefined,
  sommets: readonly Sommet[],
  secondes: number,
  reduit: boolean,
): void => {
  const figure = place?.figure;
  const suitSaBoite = place?.section === ciel.section && figure === ciel.figure;
  ciel.enVol = place?.enVol === true;
  if (place?.enVol && place.section !== ciel.section) poserLaFigure(ciel, place.figure, sommets);
  else if (figure !== ciel.figure) changerDeFigure(ciel, figure, sommets);
  const anciennes = suitSaBoite ? ciel.places : [];
  ciel.section = place?.section;
  ciel.places = sommets;
  const duree = dureeDuFondu(secondes, reduit);
  ciel.etoiles.forEach((etoile, index) => {
    const sommet = sommets[index];
    const ancienne = anciennes[index] ?? sommet;
    etoile.x += sommet.x - ancienne.x;
    etoile.y += sommet.y - ancienne.y;
    etoile.rayon = sommet.rayon;
    rapprocher(etoile, sommet, duree);
    fondre(etoile, duree);
  });
  ciel.partantes = fondreLesPartants(ciel.partantes, duree);
  ciel.trace = Math.min(1, ciel.trace + duree / DUREE_DU_TRACE);
  ciel.temps += reduit ? 0 : secondes;
};

const marquesDesSegments = ({ figure, etoiles, trace, enVol }: Ciel): Marque[] => {
  if (figure === undefined) return [];
  const { segments } = ANNEAU[figure];
  return segments.flatMap(([depart, arrivee], index): Marque[] => {
    const part = Math.min(1, trace * segments.length - index);
    if (part <= 0) return [];
    const de = etoiles[depart];
    const vers = etoiles[arrivee];
    return [
      {
        de,
        vers: { x: de.x + (vers.x - de.x) * part, y: de.y + (vers.y - de.y) * part },
        demiCote: DEMI_TRAIT,
        opacite: OPACITE_DES_TRAITS * Math.min(de.opacite, vers.opacite, trace / PART_DE_LA_MONTEE),
        genre: 'trait',
        teinte: 'figure',
        voilee: !enVol,
      },
    ];
  });
};

export const marquesDuCiel = (ciel: Ciel, reduit: boolean): Marque[] => [
  ...marquesDesSegments(ciel),
  ...[...ciel.etoiles, ...ciel.partantes].map((etoile, index): Marque => {
    const scintillement = reduit
      ? 1
      : 1 -
        SCINTILLEMENT +
        SCINTILLEMENT * Math.sin(ciel.temps * CADENCE_DU_SCINTILLEMENT + index * ANGLE_D_OR);
    return {
      de: etoile,
      vers: etoile,
      demiCote: etoile.rayon * RAYONS_DU_HALO,
      opacite: scintillement * etoile.opacite,
      genre: 'halo',
      teinte: 'etoile',
      voilee: !ciel.enVol,
    };
  }),
];
