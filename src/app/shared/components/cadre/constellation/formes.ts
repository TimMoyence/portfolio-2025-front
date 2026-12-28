export interface Position {
  readonly x: number;
  readonly y: number;
}

export interface Boite {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export type Lien = 'plein' | 'pointille';

const MARGE_DU_CONTOUR = 12;

export const liensDesEtapes = (centres: readonly Position[], hauteur: number): Lien[] =>
  centres.slice(1).map(({ y }) => (y < 0.6 * hauteur ? 'plein' : 'pointille'));

export const estTenue = (sommets: readonly Position[], largeur: number, hauteur: number): boolean =>
  sommets.filter(({ x, y }) => x >= 0 && x < largeur && y >= 0 && y < hauteur).length >=
  Math.ceil(sommets.length / 2);

export const sommetsDuContour = ({ left, top, width, height }: Boite): Position[] => {
  const gauche = left - MARGE_DU_CONTOUR;
  const haut = top - MARGE_DU_CONTOUR;
  const droite = left + width + MARGE_DU_CONTOUR;
  const bas = top + height + MARGE_DU_CONTOUR;
  const milieuX = left + width / 2;
  const milieuY = top + height / 2;
  return [
    { x: gauche, y: haut },
    { x: milieuX, y: haut },
    { x: droite, y: haut },
    { x: droite, y: milieuY },
    { x: droite, y: bas },
    { x: milieuX, y: bas },
    { x: gauche, y: bas },
    { x: gauche, y: milieuY },
  ];
};
