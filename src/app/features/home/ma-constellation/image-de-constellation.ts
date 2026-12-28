import { ETOILES, HAUTEUR_DU_CIEL, LARGEUR_DU_CIEL, traitsDe } from './etoiles';
import type { ConstellationDuVisiteur } from './lien-de-constellation';

const ECHELLE = 4;
const LARGEUR = LARGEUR_DU_CIEL * ECHELLE;
const HAUTEUR = HAUTEUR_DU_CIEL * ECHELLE + 200;
const TAILLE_DU_NOM = 112;
const TAILLE_DE_LA_MENTION = 40;
const LARGEUR_DU_NOM = LARGEUR - 160;

export function peindreLaConstellation(
  hote: HTMLElement,
  { nom, trace }: ConstellationDuVisiteur,
  mention = '',
): Promise<Blob | null> {
  const toile = hote.ownerDocument.createElement('canvas');
  Object.assign(toile, { width: LARGEUR, height: HAUTEUR });
  const pinceau = toile.getContext('2d');
  if (!pinceau) return Promise.resolve(null);
  const style = getComputedStyle(hote);
  const couleur = (nomDeCouleur: string): string => style.getPropertyValue(nomDeCouleur);

  pinceau.fillStyle = couleur('--night');
  pinceau.fillRect(0, 0, LARGEUR, HAUTEUR);

  pinceau.save();
  pinceau.scale(ECHELLE, ECHELLE);
  pinceau.strokeStyle = couleur('--menthe');
  pinceau.lineWidth = 1;
  pinceau.stroke(new Path2D(traitsDe(trace)));
  ETOILES.forEach(([x, y, rayon], numero) => {
    const reliee = trace.includes(numero);
    pinceau.globalAlpha = reliee ? 1 : 0.35;
    pinceau.fillStyle = couleur('--text-strong');
    pinceau.beginPath();
    pinceau.arc(x, y, reliee ? rayon * 1.3 : rayon, 0, 2 * Math.PI);
    pinceau.fill();
  });
  pinceau.restore();

  const police = (taille: number): string => `${taille}px ${couleur('--font-display')}`;
  pinceau.fillStyle = couleur('--text-strong');
  pinceau.textAlign = 'center';
  pinceau.font = police(TAILLE_DU_NOM);
  const etendue = pinceau.measureText(nom).width;
  pinceau.font = police(TAILLE_DU_NOM * Math.min(1, LARGEUR_DU_NOM / etendue));
  pinceau.fillText(nom, LARGEUR / 2, HAUTEUR - 110);
  pinceau.font = police(TAILLE_DE_LA_MENTION);
  pinceau.fillText(mention, LARGEUR / 2, HAUTEUR - 40);

  return new Promise((rendre) => toile.toBlob(rendre, 'image/png'));
}
