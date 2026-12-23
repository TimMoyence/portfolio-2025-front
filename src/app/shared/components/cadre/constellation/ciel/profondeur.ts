import type { Position } from '../voisins';

export interface Astre {
  readonly x: number;
  readonly y: number;
  readonly profondeur: number;
  readonly opacite: number;
  readonly phase: number;
  readonly cadence: number;
  readonly accent: boolean;
}

export interface Regard {
  x: number;
  y: number;
  defile: number;
}

const ASTRES_AU_PLUS = 620;
const SURFACE_PAR_ASTRE = 2100;
const PART_DES_ACCENTS = 0.12;
const PROFONDEUR_D_UN_HALO = 0.72;
const DEBORD = 24;
const PART_DU_DEFILEMENT = 0.16;
const COURSE_AU_POINTEUR = { x: 38, y: 26 };
const DERIVE = { fixe: 1.2, proche: 3.4 };
const VIVACITE = { pointeur: 3.2, defilement: 7 };
const SCINTILLEMENT = 0.22;

export const nombreDAstres = (largeur: number, hauteur: number): number =>
  Math.min(ASTRES_AU_PLUS, Math.round((largeur * hauteur) / SURFACE_PAR_ASTRE));

export const semer = (nombre: number, hasard: () => number): Astre[] =>
  Array.from({ length: nombre }, () => {
    const profondeur = hasard() ** 2.2;
    return {
      x: hasard(),
      y: hasard(),
      profondeur,
      opacite: 0.22 + 0.6 * profondeur,
      phase: hasard() * Math.PI * 2,
      cadence: 0.4 + hasard() * 0.9,
      accent: hasard() < PART_DES_ACCENTS,
    };
  });

export const regardPose = (defile: number): Regard => ({ x: 0, y: 0, defile });

export const suivreLeRegard = (
  regard: Regard,
  but: Readonly<Regard>,
  secondes: number,
  reduit: boolean,
): void => {
  if (reduit) return;
  const auPointeur = 1 - Math.exp(-secondes * VIVACITE.pointeur);
  regard.x += (but.x - regard.x) * auPointeur;
  regard.y += (but.y - regard.y) * auPointeur;
  regard.defile += (but.defile - regard.defile) * (1 - Math.exp(-secondes * VIVACITE.defilement));
};

export const aUnHalo = ({ profondeur }: Astre): boolean => profondeur > PROFONDEUR_D_UN_HALO;

export const demiCoteDeLAstre = (astre: Astre): number =>
  (1.6 + 2.6 * astre.profondeur) * (aUnHalo(astre) ? 3.5 : 1);

const dansLEcran = (valeur: number, etendue: number): number => {
  const tour = etendue + 2 * DEBORD;
  return (((valeur % tour) + tour) % tour) - DEBORD;
};

export const placerLAstre = (
  { x, y, profondeur }: Astre,
  regard: Readonly<Regard>,
  temps: number,
  largeur: number,
  hauteur: number,
): Position => {
  const part = 0.15 + profondeur;
  return {
    x: dansLEcran(
      x * (largeur + 2 * DEBORD) +
        temps * (DERIVE.fixe + DERIVE.proche * profondeur) -
        regard.x * COURSE_AU_POINTEUR.x * part,
      largeur,
    ),
    y: dansLEcran(
      y * (hauteur + 2 * DEBORD) -
        regard.defile * PART_DU_DEFILEMENT * part -
        regard.y * COURSE_AU_POINTEUR.y * part,
      hauteur,
    ),
  };
};

const AMPLITUDE_DE_L_ELAN = 0.9;

export const pousserParLElan = (
  { x, y }: Position,
  { profondeur }: Astre,
  elan: number,
  largeur: number,
  hauteur: number,
): Position => {
  const echelle = 1 + elan * AMPLITUDE_DE_L_ELAN * (0.15 + profondeur);
  return {
    x: largeur / 2 + (x - largeur / 2) * echelle,
    y: hauteur / 2 + (y - hauteur / 2) * echelle,
  };
};

export const eclatDeLAstre = (
  { opacite, cadence, phase }: Astre,
  temps: number,
  reduit: boolean,
): number =>
  reduit
    ? opacite
    : opacite * (1 - SCINTILLEMENT + SCINTILLEMENT * Math.sin(temps * cadence + phase));
