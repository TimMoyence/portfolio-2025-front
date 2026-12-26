const ESPACE_A_INSECABILISER = String.raw`\u0020[:;?!]|(?<=\d)\u0020(?:%|\d{3}(?!\d))`;
const GUILLEMET_COLLE = String.raw`«(?![\u00a0\u202f])|(?<![\u00a0\u202f])»`;
export const COLLEE_EN_FRANCAIS = new RegExp(`${ESPACE_A_INSECABILISER}|${GUILLEMET_COLLE}`, 'gu');
export const ESPACEE_EN_ANGLAIS = /\s[:;?!]/gu;

export const fautes = (texte: string, motif: RegExp): string[] =>
  [...texte.matchAll(motif)].map(({ index }) => texte.slice(Math.max(0, index - 24), index + 8));
