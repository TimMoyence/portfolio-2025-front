export type Hypothese = 'prestations' | 'prix' | 'charges';

export interface RefusDeRentabilite {
  readonly refus: 'positif' | 'entier' | 'prix';
  readonly champ: Hypothese;
}

export interface Rentabilite {
  readonly refus?: undefined;
  readonly ventes: number;
  readonly charges: number;
  readonly resultat: number;
  readonly marge: number | null;
}

const PRIX_MINIMAL = 1;
const HYPOTHESES: readonly Hypothese[] = ['prestations', 'prix', 'charges'];

export function calculerLaRentabilite(
  hypotheses: Readonly<Record<Hypothese, number | null>>,
): Rentabilite | RefusDeRentabilite {
  const illisible = HYPOTHESES.find((champ) => {
    const valeur = hypotheses[champ];
    return valeur === null || Number.isNaN(valeur) || valeur < 0;
  });
  if (illisible) return { refus: 'positif', champ: illisible };
  const [prestations, prix, charges] = HYPOTHESES.map((champ) => hypotheses[champ] ?? 0);
  if (!Number.isInteger(prestations)) return { refus: 'entier', champ: 'prestations' };
  if (prix < PRIX_MINIMAL) return { refus: 'prix', champ: 'prix' };
  const ventes = prestations * prix;
  const resultat = ventes - charges;
  return { ventes, charges, resultat, marge: ventes === 0 ? null : resultat / ventes };
}
