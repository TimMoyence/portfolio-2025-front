import type { VueDuRecit } from '../../../shared/components/cadre/lieu/scene/contrat-de-la-scene';

export interface Chapitre {
  readonly debut: number;
  readonly fin: number;
}

const ECRANS_AVANT_LE_DERNIER = 1.5;
const VITESSE_DU_FONDU = 2.4;

const borner = (part: number): number => Math.min(1, Math.max(0, part));

export function vueAuDefilement(
  chapitres: readonly Chapitre[],
  y: number,
  hauteur: number,
): VueDuRecit {
  const chapitre = Math.max(0, chapitres.filter(({ debut }) => y >= debut).length - 1);
  const { debut, fin } = chapitres[chapitre];
  const suivant = chapitres.at(chapitre + 1);
  if (y <= fin || suivant === undefined) {
    return { chapitre, passage: 0, lecture: borner((y - debut) / Math.max(1, fin - debut)) };
  }
  if (chapitre === chapitres.length - 2) {
    const approche = y >= suivant.debut - hauteur * ECRANS_AVANT_LE_DERNIER;
    return { chapitre, passage: Number(approche), lecture: 1 };
  }
  return { chapitre, passage: borner((y - fin) / (suivant.debut - fin)), lecture: 1 };
}

export const opaciteDuTexte = (haut: number, bas: number, hauteur: number): number =>
  borner(1 - (Math.max(haut, hauteur - bas, 0) / hauteur) * VITESSE_DU_FONDU);
