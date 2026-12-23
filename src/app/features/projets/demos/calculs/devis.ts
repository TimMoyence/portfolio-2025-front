export const PRIX_PAR_JOUR = 15;

export const VELOS_AU_PLUS = 10;
const UN_JOUR = 86_400_000;

const minuitUtc = (jour: string): number => Date.parse(`+${jour.padStart(12, '0')}`);

export interface RefusDeDevis {
  readonly refus: 'velos' | 'dates' | 'ordre';
}

export interface Devis {
  readonly refus?: undefined;
  readonly velos: number;
  readonly jours: number;
  readonly total: number;
}

export function deviser(velos: number | null, debut: string, fin: string): Devis | RefusDeDevis {
  if (velos === null || !Number.isInteger(velos) || velos < 1 || velos > VELOS_AU_PLUS)
    return { refus: 'velos' };
  if (!debut || !fin) return { refus: 'dates' };
  const jours = (minuitUtc(fin) - minuitUtc(debut)) / UN_JOUR + 1;
  if (jours < 1) return { refus: 'ordre' };
  return { velos, jours, total: velos * jours * PRIX_PAR_JOUR };
}
