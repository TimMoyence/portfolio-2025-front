export type MarqueurDeSerie = 'rond' | 'carre' | 'losange';

const MARQUEURS: readonly MarqueurDeSerie[] = ['rond', 'carre', 'losange'];

export function marqueurDeSerie(rang: number): MarqueurDeSerie {
  return MARQUEURS[rang % MARQUEURS.length];
}
