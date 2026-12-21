export const COLLEE_EN_FRANCAIS =
  /\u0020[:;?!]|(?<=\d)\u0020%|«(?![\u00a0\u202f])|(?<![\u00a0\u202f])»/gu;
export const ESPACEE_EN_ANGLAIS = /\s[:;?!]/gu;

export const fautes = (texte: string, motif: RegExp): string[] =>
  [...texte.matchAll(motif)].map(({ index }) => texte.slice(Math.max(0, index - 24), index + 8));
