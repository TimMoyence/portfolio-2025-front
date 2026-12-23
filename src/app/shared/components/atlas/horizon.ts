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
