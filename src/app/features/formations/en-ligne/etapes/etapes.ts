import type { ContenuDeFormation } from '../formation.model';

const PREFIXE = 'etape-';

type GenreDEtape = 'depart' | 'hypothese' | 'atelier' | 'cas' | 'comprendre' | 'refaire' | 'bilan';

export interface Etape {
  readonly genre: GenreDEtape;
  readonly nom: string;
  readonly repere: string;
  readonly pratique?: string;
}

export const NOMS_DES_ETAPES: Readonly<Record<Exclude<GenreDEtape, 'hypothese'>, string>> = {
  depart: $localize`:@@etapes.depart:Départ`,
  atelier: $localize`:@@etapes.atelier:Atelier`,
  cas: $localize`:@@etapes.cas:Le cas réel`,
  comprendre: $localize`:@@etapes.comprendre:Comprendre`,
  refaire: $localize`:@@etapes.refaire:À refaire`,
  bilan: $localize`:@@etapes.bilan:Bilan`,
};

const etapeCommune = (genre: keyof typeof NOMS_DES_ETAPES): Etape => ({
  genre,
  nom: NOMS_DES_ETAPES[genre],
  repere: NOMS_DES_ETAPES[genre],
});

export function etapesDe({ hypotheses }: ContenuDeFormation): readonly Etape[] {
  const deLaFormation =
    hypotheses === undefined
      ? (['atelier', 'cas', 'comprendre'] as const).map(etapeCommune)
      : [
          ...hypotheses.map(({ nom, pratique }, rang): Etape => ({
            genre: 'hypothese',
            nom,
            pratique,
            repere: $localize`:@@etapes.hypothese:Hypothèse ${rang + 1}:rang: sur ${hypotheses.length}:total:`,
          })),
          etapeCommune('atelier'),
        ];
  return [etapeCommune('depart'), ...deLaFormation, etapeCommune('refaire'), etapeCommune('bilan')];
}

export function repereDeLEtape(etapes: readonly Etape[], numero: number, minutes: number): string {
  const { genre, repere } = etapes[numero - 1];
  if (genre === 'bilan') {
    return repere;
  }
  if (genre === 'depart') {
    return $localize`:@@etapes.duree:${repere}:etape: · ${minutes}:minutes: min`;
  }
  const restantes = etapes.length - numero + 1;
  const reste = Math.ceil((minutes * restantes) / etapes.length);
  return $localize`:@@etapes.reste:${repere}:etape: · encore ${reste}:minutes: min`;
}

export const numeroDeLHypothese = (rang: number): number => rang + 2;

export const fragmentDeLEtape = (numero: number): string => `${PREFIXE}${numero}`;

export function etapeNommee(fragment: string | null, total: number): number | null {
  const numero = Number(/^etape-(\d+)$/.exec(fragment ?? '')?.[1]);
  return numero >= 1 && numero <= total ? numero : null;
}

export function etapeDuFragment(fragment: string | null, total: number): number | null {
  if (fragment !== null && !fragment.startsWith(PREFIXE)) {
    return null;
  }
  return etapeNommee(fragment, total) ?? 1;
}
