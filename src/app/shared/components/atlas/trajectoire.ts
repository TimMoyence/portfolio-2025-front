import type { Boite } from '../cadre/constellation/formes';

export const DUREE_DU_VOL = 1200;

export const DEUX_COLONNES = 1024;
const SOUS_LE_MENU = 96;
const SOUS_LE_RETOUR = 128;

export const boiteDeLaFiche = (largeur: number, hauteur: number, defile: number): Boite =>
  largeur < DEUX_COLONNES
    ? {
        left: 0,
        top: SOUS_LE_RETOUR - defile,
        width: largeur,
        height: hauteur * 0.5 + SOUS_LE_MENU - SOUS_LE_RETOUR,
      }
    : {
        left: largeur * 0.52,
        top: SOUS_LE_MENU - defile,
        width: largeur * 0.44,
        height: Math.min(hauteur * 0.6, largeur * 0.44),
      };

const adoucir = (part: number): number => part * part * (3 - 2 * part);

export const boiteEnVol = (depart: Boite, arrivee: Boite, part: number): Boite => {
  const avance = adoucir(Math.min(1, Math.max(0, part)));
  const entre = (de: number, vers: number): number => de + (vers - de) * avance;
  return {
    left: entre(depart.left, arrivee.left),
    top: entre(depart.top, arrivee.top),
    width: entre(depart.width, arrivee.width),
    height: entre(depart.height, arrivee.height),
  };
};
