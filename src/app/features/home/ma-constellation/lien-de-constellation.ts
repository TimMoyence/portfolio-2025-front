export interface ConstellationDuVisiteur {
  readonly nom: string;
  readonly trace: readonly number[];
}

export const POINTS_AU_PLUS = 60;
const ETOILES_AU_MOINS = 3;
const CARACTERES_AU_PLUS = 40;
const LONGUEUR_AU_PLUS = 400;

const CLE = 'constellation=';
const GRAMMAIRE = new RegExp(
  `^${CLE}1\\.((?:[0-3]\\d){${ETOILES_AU_MOINS},${POINTS_AU_PLUS}})\\.([\\w-]+)$`,
);
const INVISIBLES = /(?!\u200d)[\p{Cc}\p{Cf}\p{Cs}]/gu;

export const nomPropre = (saisie: string): string => {
  const nom = saisie
    .replace(/\s/g, ' ')
    .replace(INVISIBLES, '')
    .split(' ')
    .filter(Boolean)
    .join(' ');
  return /[^\s\p{Default_Ignorable_Code_Point}]/u.test(nom) ? nom : '';
};

export const limiterLeNom = (saisie: string): string => {
  const caracteres = [...nomPropre(saisie)];
  return caracteres.length > CARACTERES_AU_PLUS
    ? caracteres.slice(0, CARACTERES_AU_PLUS).join('')
    : saisie;
};

export const etoilesManquantes = (trace: readonly number[]): number =>
  Math.max(0, ETOILES_AU_MOINS - new Set(trace).size);

export function ecrireLeLien({ nom, trace }: ConstellationDuVisiteur): string {
  const octets = Array.from(new TextEncoder().encode(nom), (octet) => String.fromCharCode(octet));
  const nomCode = btoa(octets.join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
  return `${CLE}1.${trace.map((numero) => String(numero).padStart(2, '0')).join('')}.${nomCode}`;
}

function decoderLeNom(nomCode: string): string | null {
  try {
    const octets = atob(nomCode.replaceAll('-', '+').replaceAll('_', '/'));
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      Uint8Array.from(octets, (octet) => octet.charCodeAt(0)),
    );
  } catch {
    return null;
  }
}

export function lireLeLien(
  fragment: string | null | undefined,
): ConstellationDuVisiteur | null | undefined {
  if (!fragment?.startsWith(CLE)) return undefined;
  if (fragment.length > LONGUEUR_AU_PLUS) return null;
  const [, etoiles = '', nomCode = ''] = GRAMMAIRE.exec(fragment) ?? [];
  const nom = decoderLeNom(nomCode);
  if (!nom || nom !== limiterLeNom(nomPropre(nom))) return null;
  const trace = (etoiles.match(/../g) ?? []).map(Number);
  const constellation = { nom, trace };
  const repetee = trace.some((numero, rang) => numero === trace[rang - 1]);
  return etoilesManquantes(trace) > 0 || repetee || ecrireLeLien(constellation) !== fragment
    ? null
    : constellation;
}
