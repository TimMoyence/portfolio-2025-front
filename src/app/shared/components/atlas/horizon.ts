import type { Etoile, Figure } from '../cadre/constellation/ciel/figures';

const DEGRE = Math.PI / 180;
const JOUR_EN_MS = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12);
const ANGLE_A_J2000 = 280.4606;
const ROTATION_PAR_JOUR = 360.98564737;
const BORDEAUX = { latitude: 44.84, longitude: -0.58 };

export const etoilePrincipale = ({ etoiles }: Figure): Etoile =>
  etoiles.reduce((plusVive, etoile) => (etoile[2] < plusVive[2] ? etoile : plusVive));

export const hauteurSurBordeaux = (
  [ascensionDroite, declinaison]: Etoile,
  instant: Date,
): number => {
  const jours = (instant.getTime() - J2000) / JOUR_EN_MS;
  const angleHoraire =
    ANGLE_A_J2000 + ROTATION_PAR_JOUR * jours + BORDEAUX.longitude - ascensionDroite;
  const latitude = BORDEAUX.latitude * DEGRE;
  const sinus =
    Math.sin(latitude) * Math.sin(declinaison * DEGRE) +
    Math.cos(latitude) * Math.cos(declinaison * DEGRE) * Math.cos(angleHoraire * DEGRE);
  return Math.asin(sinus) / DEGRE;
};

export const estLevee = (hauteur: number): boolean => hauteur > 0;

export interface PlaceDansLeCiel {
  readonly rang: number;
  readonly colonne: number;
  readonly etendue: number;
}

const COLONNES = 24;

export function rangerLeCiel(
  etendues: readonly number[],
  { premierRang, rangeesReduites }: { premierRang: number; rangeesReduites: number },
): { places: readonly PlaceDansLeCiel[]; rangSuivant: number } {
  const ouvrir = (numero: number) => ({
    numero,
    libre: numero < rangeesReduites ? COLONNES / 2 : COLONNES,
    etendues: [] as number[],
  });
  const rangees = [ouvrir(0)];
  for (const etendue of etendues) {
    if (rangees[rangees.length - 1].libre < etendue) rangees.push(ouvrir(rangees.length));
    const rangee = rangees[rangees.length - 1];
    rangee.etendues.push(etendue);
    rangee.libre -= etendue;
  }
  const places = rangees.flatMap(({ numero, libre, etendues: rangee }) => {
    let bord = numero < rangeesReduites ? 1 + COLONNES / 2 : 1;
    return rangee.map((etendue, rang) => {
      const colonne = bord + Math.floor(((rang + 0.5) * libre) / rangee.length);
      bord += etendue;
      return { rang: premierRang + numero, colonne, etendue };
    });
  });
  return { places, rangSuivant: premierRang + Math.max(rangees.length, rangeesReduites) };
}
