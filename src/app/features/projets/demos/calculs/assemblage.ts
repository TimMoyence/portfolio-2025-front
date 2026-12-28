export const LOTS = { A: 300, B: 200 } as const;

export type Lot = keyof typeof LOTS;

export type RefusDAssemblage =
  | { readonly refus: 'format' | 'depassement'; readonly lot: Lot }
  | { readonly refus: 'un-seul-lot' };

export interface Assemblage {
  readonly refus?: undefined;
  readonly volume: number;
  readonly pris: Readonly<Record<Lot, number>>;
  readonly restes: Readonly<Record<Lot, number>>;
}

const NOMS: readonly Lot[] = ['A', 'B'];

export function assembler(
  saisies: Readonly<Record<Lot, number | null>>,
): Assemblage | RefusDAssemblage {
  const pris = { A: saisies.A ?? 0, B: saisies.B ?? 0 };
  const malEcrit = NOMS.find((lot) => !Number.isInteger(pris[lot]) || pris[lot] < 0);
  if (malEcrit) return { refus: 'format', lot: malEcrit };
  const depasse = NOMS.find((lot) => pris[lot] > LOTS[lot]);
  if (depasse) return { refus: 'depassement', lot: depasse };
  if (pris.A === 0 || pris.B === 0) return { refus: 'un-seul-lot' };
  return {
    volume: pris.A + pris.B,
    pris,
    restes: { A: LOTS.A - pris.A, B: LOTS.B - pris.B },
  };
}
