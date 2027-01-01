type Reception = Pick<PerformanceResourceTiming, 'transferSize' | 'responseStart' | 'responseEnd'>;

interface Periode {
  readonly debut: number;
  readonly fin: number;
}

const BITS_PAR_SECONDE_AU_MOINS = 3_000_000;
const OCTETS_POUR_JUGER = 100_000;
const GROS_FICHIER = 50_000;

const somme = (valeurs: readonly number[]): number => valeurs.reduce((a, b) => a + b, 0);

const sansRecouvrement = (gros: readonly Reception[]): readonly Periode[] => {
  let fin = 0;
  return [...gros]
    .sort((a, b) => a.responseStart - b.responseStart)
    .map(({ responseStart, responseEnd }) => {
      const debut = Math.max(fin, responseStart);
      fin = Math.max(fin, responseEnd);
      return { debut, fin };
    });
};

const octetsPendant = (
  { debut, fin }: Periode,
  { transferSize, responseStart, responseEnd }: Reception,
): number => {
  const commun = Math.min(fin, responseEnd) - Math.max(debut, responseStart);
  return commun > 0 ? (transferSize * commun) / (responseEnd - responseStart) : 0;
};

export function reseauLent(receptions: readonly Reception[]): boolean {
  const gros = receptions.filter(({ transferSize }) => transferSize >= GROS_FICHIER);
  if (somme(gros.map(({ transferSize }) => transferSize)) < OCTETS_POUR_JUGER) return false;
  const periodes = sansRecouvrement(gros);
  const octets = somme(
    periodes.flatMap((periode) => receptions.map((recue) => octetsPendant(periode, recue))),
  );
  const secondes = somme(periodes.map(({ debut, fin }) => fin - debut)) / 1000;
  return octets * 8 < BITS_PAR_SECONDE_AU_MOINS * secondes;
}
