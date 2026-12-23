import {
  creerChamp,
  dureeDuFondu,
  estomper,
  pointsLibres,
  rapprocher,
  redimensionner,
  tenirLesFormes,
  type Champ,
  type Demande,
  type Point,
} from '../champ';
import type { Boite, Lien } from '../formes';
import {
  POINTEUR_INACTIF,
  attirerVersLAnneau,
  pousserParLOnde,
  type EtatDuPointeur,
  type Onde,
} from '../pointeur';
import { opaciteDuTrait, traitsParGrille, type Position } from '../voisins';
import { sommetsDuCiel } from './ciel';
import { cielVide, marquesDuCiel, suivreLeCiel, type Ciel, type Place } from './etoiles';
import { ANNEAU } from './figures';
import type { Marque } from './marques';
import {
  aUnHalo,
  demiCoteDeLAstre,
  eclatDeLAstre,
  nombreDAstres,
  placerLAstre,
  pousserParLElan,
  regardPose,
  semer,
  suivreLeRegard,
  type Astre,
  type Regard,
} from './profondeur';

export interface DemandeDessinee extends Demande {
  readonly liens?: readonly Lien[];
}

export interface PlaceDansLEcran extends Place {
  readonly boite: Boite;
}

export interface Monde {
  readonly champ: Champ;
  readonly ciel: Ciel;
  readonly regard: Regard;
  readonly but: Regard;
  astres: Astre[];
  pointeur: EtatDuPointeur;
  ondes: Onde[];
  temps: number;
  elan: number;
}

const MARGE_DE_REBOUCLAGE = 20;
const DUREE_DE_L_ONDE = 0.8;
const OPACITE_D_UN_TRAIT_POUSSE = 0.43;
const CADENCE = 60;
const CREDIT_A_LA_NAISSANCE = 0.05;
const LENTEUR = 0.24;
const DEMI_TRAIT_DU_RESEAU = 0.5;
const DEMI_TRAIT_D_UNE_FORME = 0.6;

export const creerLeMonde = (
  largeur: number,
  hauteur: number,
  defile: number,
  hasard: () => number,
): Monde => ({
  champ: creerChamp(largeur, hauteur, hasard),
  ciel: cielVide(),
  regard: regardPose(defile),
  but: regardPose(defile),
  astres: semer(nombreDAstres(largeur, hauteur), hasard),
  pointeur: POINTEUR_INACTIF,
  ondes: [],
  temps: 0,
  elan: 0,
});

export const agrandirLeMonde = (
  monde: Monde,
  largeur: number,
  hauteur: number,
  hasard: () => number,
): void => {
  redimensionner(monde.champ, largeur, hauteur, hasard);
  const gardes = monde.astres.slice(0, nombreDAstres(largeur, hauteur));
  monde.astres = [...gardes, ...semer(nombreDAstres(largeur, hauteur) - gardes.length, hasard)];
  monde.ondes = [];
};

const deriver = (point: Point, temps: number, images: number): void => {
  point.x += (point.vx + Math.sin(temps + point.phase) * 0.05) * images;
  point.y += (point.vy + Math.cos(temps * 0.8 + point.phase) * 0.05) * images;
};

const reboucler = (point: Point, largeur: number, hauteur: number): void => {
  if (point.x < -MARGE_DE_REBOUCLAGE) point.x = largeur + MARGE_DE_REBOUCLAGE;
  else if (point.x > largeur + MARGE_DE_REBOUCLAGE) point.x = -MARGE_DE_REBOUCLAGE;
  if (point.y < -MARGE_DE_REBOUCLAGE) point.y = hauteur + MARGE_DE_REBOUCLAGE;
  else if (point.y > hauteur + MARGE_DE_REBOUCLAGE) point.y = -MARGE_DE_REBOUCLAGE;
};

const sommetsTenus = (champ: Champ): Map<Point, Position> =>
  new Map(
    champ.formes.flatMap(({ points, sommets }) =>
      points.map((point, index): [Point, Position] => [point, sommets[index]]),
    ),
  );

export const avancer = (
  monde: Monde,
  demandes: readonly Demande[],
  place: PlaceDansLEcran | undefined,
  secondes: number,
  reduit: boolean,
): void => {
  const { champ, ciel } = monde;
  const naissance = Math.min(secondes, CREDIT_A_LA_NAISSANCE);
  suivreLeCiel(
    ciel,
    place,
    place ? sommetsDuCiel(ANNEAU[place.figure], place.boite) : [],
    place?.figure === ciel.figure ? secondes : naissance,
    reduit,
  );
  const duree = dureeDuFondu(secondes, reduit);
  if (!reduit) estomper(champ, duree);
  tenirLesFormes(champ, demandes);
  if (reduit) estomper(champ, duree);
  const tenus = sommetsTenus(champ);
  if (reduit) {
    tenus.forEach((sommet, point) => rapprocher(point, sommet, duree));
    return;
  }
  suivreLeRegard(monde.regard, monde.but, secondes, reduit);
  monde.temps += secondes * LENTEUR;
  const images = secondes * CADENCE;
  for (const point of pointsLibres(champ)) {
    deriver(point, monde.temps, images);
    attirerVersLAnneau(point, monde.pointeur);
    reboucler(point, champ.largeur, champ.hauteur);
  }
  tenus.forEach((sommet, point) => {
    rapprocher(point, sommet, duree);
    attirerVersLAnneau(point, monde.pointeur);
  });
  for (const onde of monde.ondes)
    pousserParLOnde(onde, champ.points, onde.age > 0 ? secondes : naissance);
  monde.ondes = monde.ondes.filter(({ age }) => age < DUREE_DE_L_ONDE);
};

const marquesDesAstres = (
  { astres, regard, ciel, champ, elan }: Monde,
  reduit: boolean,
): Marque[] =>
  astres.map((astre) => {
    const { largeur, hauteur } = champ;
    const place = pousserParLElan(
      placerLAstre(astre, regard, ciel.temps, largeur, hauteur),
      astre,
      elan,
      largeur,
      hauteur,
    );
    return {
      de: place,
      vers: place,
      demiCote: demiCoteDeLAstre(astre),
      opacite: eclatDeLAstre(astre, ciel.temps, reduit),
      genre: aUnHalo(astre) ? 'halo' : 'point',
      teinte: astre.accent ? 'accent' : 'astre',
      voilee: true,
    };
  });

const marquesDuReseau = (monde: Monde, points: readonly Point[]): Marque[] => {
  const positions: Position[] = monde.pointeur.actif ? [...points, monde.pointeur] : [...points];
  const pousses = new Set(
    monde.ondes.flatMap(({ poussees }) => [...poussees].map((index) => monde.champ.points[index])),
  );
  return traitsParGrille(positions).map(({ a, b, distance }) => {
    const bouts = [points.at(a), b < points.length ? points[b] : undefined];
    const pousse = bouts.some((point) => point && pousses.has(point));
    return {
      de: positions[a],
      vers: positions[b],
      demiCote: DEMI_TRAIT_DU_RESEAU,
      opacite: bouts.reduce(
        (opacite, point) => opacite * (point?.opacite ?? 1),
        pousse ? OPACITE_D_UN_TRAIT_POUSSE : opaciteDuTrait(distance),
      ),
      genre: 'trait',
      teinte: 'fil',
      voilee: true,
    };
  });
};

const marquesDesFormes = (monde: Monde, demandes: readonly DemandeDessinee[]): Marque[] =>
  monde.champ.formes.flatMap(({ cle, points }) => {
    const trait = (de: Point, vers: Point, opacite: number, genre: Marque['genre']): Marque => ({
      de,
      vers,
      demiCote: DEMI_TRAIT_D_UNE_FORME,
      opacite,
      genre,
      teinte: 'repere',
      voilee: false,
    });
    const liens = demandes.find((demande) => demande.cle === cle)?.liens;
    return liens
      ? liens.map((lien, index) =>
          lien === 'plein'
            ? trait(points[index], points[index + 1], 0.6, 'trait')
            : trait(points[index], points[index + 1], 0.4, 'pointille'),
        )
      : points.map((point, index) =>
          trait(point, points[(index + 1) % points.length], 0.45 * point.opacite, 'trait'),
        );
  });

const marquesDesPoints = (monde: Monde, points: readonly Point[], reduit: boolean): Marque[] => {
  const tenus = sommetsTenus(monde.champ);
  return points.map((point) => {
    const tenu = tenus.has(point);
    const pulsation = reduit ? 1 : 0.85 + Math.sin(monde.temps * 2 + point.phase) * 0.15;
    return {
      de: point,
      vers: point,
      demiCote: point.rayon * 5 * pulsation,
      opacite: (tenu ? 0.9 : 0.6) * point.opacite,
      genre: 'halo',
      teinte: tenu ? 'repere' : 'fil',
      voilee: !tenu,
    };
  });
};

export const marquesDuMonde = (
  monde: Monde,
  demandes: readonly DemandeDessinee[],
  reduit: boolean,
): Marque[] => {
  const { champ } = monde;
  const points = [
    ...champ.points,
    ...champ.formes.flatMap((forme) => forme.points.filter(({ ne }) => ne)),
    ...champ.partants,
  ];
  return [
    ...marquesDesAstres(monde, reduit),
    ...marquesDuCiel(monde.ciel, reduit),
    ...marquesDuReseau(monde, points),
    ...marquesDesFormes(monde, demandes),
    ...marquesDesPoints(monde, points, reduit),
  ];
};
