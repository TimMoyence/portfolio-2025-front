import type { Curseur } from '../../hypotheses/hypothese.model';

export const CURSEUR_DE_LA_PART_ENTIERE: Omit<Curseur, 'intitule'> = {
  bornes: { min: 0, max: 100 },
  pas: 25,
  depart: 0,
  unite: '%',
  mesure: { min: 100, max: 100 },
  accepte: { min: 100, max: 100 },
};
