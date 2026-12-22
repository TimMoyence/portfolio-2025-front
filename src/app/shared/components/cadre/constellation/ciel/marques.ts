import type { Position } from '../voisins';

export const TEINTES = ['astre', 'accent', 'fil', 'figure', 'etoile', 'repere'] as const;
export const GENRES = ['trait', 'pointille', 'point', 'halo'] as const;

export type Teinte = (typeof TEINTES)[number];
export type Palette = Readonly<Record<Teinte, readonly [number, number, number, number]>>;

export interface Marque {
  readonly de: Position;
  readonly vers: Position;
  readonly demiCote: number;
  readonly opacite: number;
  readonly genre: (typeof GENRES)[number];
  readonly teinte: Teinte;
  readonly voilee: boolean;
}

export const NUIT: Palette = {
  astre: [0.93, 0.96, 1, 1],
  accent: [1, 0.86, 0.68, 1],
  fil: [0.62, 0.76, 0.96, 1],
  figure: [0.75, 0.93, 0.9, 1],
  etoile: [0.75, 0.93, 0.9, 1],
  repere: [0.75, 0.93, 0.9, 1],
};

export const JOUR: Palette = {
  astre: [0.27, 0.47, 0.6, 0.55],
  accent: [0.15, 0.45, 0.4, 0.55],
  fil: [0.25, 0.5, 0.58, 0.55],
  figure: [0.15, 0.45, 0.4, 0.55],
  etoile: [0.15, 0.45, 0.4, 0.7],
  repere: [0.15, 0.45, 0.4, 1],
};
