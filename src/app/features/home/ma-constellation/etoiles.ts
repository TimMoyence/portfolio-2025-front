export const LARGEUR_DU_CIEL = 400;
export const HAUTEUR_DU_CIEL = 300;

export const ETOILES: readonly (readonly [x: number, y: number, rayon: number])[] = [
  [27, 45, 1.7],
  [72, 29, 1.6],
  [116, 20, 2.8],
  [179, 50, 2.8],
  [223, 35, 1.8],
  [254, 53, 1.8],
  [314, 25, 1.8],
  [358, 33, 2.8],
  [44, 78, 1.6],
  [87, 71, 2.1],
  [133, 86, 3.9],
  [186, 101, 3.2],
  [228, 99, 1.7],
  [278, 84, 3],
  [329, 86, 2.8],
  [373, 91, 1.9],
  [30, 133, 1.8],
  [73, 136, 2.1],
  [121, 171, 3.5],
  [173, 168, 2.2],
  [221, 150, 3],
  [256, 164, 2.7],
  [320, 132, 2.4],
  [368, 135, 4.1],
  [19, 227, 1.6],
  [72, 209, 3.4],
  [120, 228, 3],
  [186, 214, 2.3],
  [243, 219, 1.6],
  [278, 213, 2],
  [344, 204, 1.6],
  [383, 227, 3.5],
  [22, 280, 3.2],
  [81, 272, 1.9],
  [124, 265, 1.6],
  [164, 249, 3],
  [229, 263, 2],
  [279, 263, 2.4],
  [317, 279, 3.2],
  [358, 270, 3.2],
];

const MARGE_DU_CADRE = 14;

export const cadreDe = (trace: readonly number[]): string => {
  const xs = trace.map((numero) => ETOILES[numero][0]);
  const ys = trace.map((numero) => ETOILES[numero][1]);
  const gauche = Math.min(...xs) - MARGE_DU_CADRE;
  const haut = Math.min(...ys) - MARGE_DU_CADRE;
  const largeur = Math.max(...xs) + MARGE_DU_CADRE - gauche;
  const hauteur = Math.max(...ys) + MARGE_DU_CADRE - haut;
  return `${gauche} ${haut} ${largeur} ${hauteur}`;
};

export const traitsDe = (trace: readonly number[]): string =>
  trace
    .map((numero, rang) => `${rang === 0 ? 'M' : 'L'}${ETOILES[numero][0]} ${ETOILES[numero][1]}`)
    .join('');
