const CHIFFRE_D_ETUDE = /\d\s?(?:%|points?)/iu;

const EFFETS_FRANCAIS =
  /ne change rien|aucun effet|sans effet|ça aide|ne sert à rien|inutile|\bnuit\b|\bsuffit\b/iu;

const EFFETS_ANGLAIS = /no effect|makes no difference|\bhurts?\b|useless|it helps/iu;

export const devoileUnResultat = (texte: string): boolean =>
  [CHIFFRE_D_ETUDE, EFFETS_FRANCAIS, EFFETS_ANGLAIS].some((motif) => motif.test(texte));
