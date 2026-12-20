export type Note = `${number}`;

export interface SourceDatee {
  readonly titre: string;
  readonly lien: string;
  readonly date: string;
  readonly nature: 'publie' | 'consulte';
}

export interface TableauDeMesures {
  readonly legende: string;
  readonly entetes: readonly string[];
  readonly lignes: readonly { readonly intitule: string; readonly notes: readonly Note[] }[];
}

export interface PassageExplique {
  readonly titre: string;
  readonly paragraphes: readonly string[];
  readonly points?: readonly string[];
  readonly tableau?: TableauDeMesures;
}

export interface CasReel {
  readonly titre: string;
  readonly date: string;
  readonly avant: readonly string[];
  readonly piece: { readonly titre: string; readonly texte: string };
  readonly apres: readonly string[];
  readonly lien: { readonly libelle: string; readonly adresse: string };
}

export interface ContenuDeFormation {
  readonly titre: string;
  readonly accroche: string;
  readonly promesses: readonly string[];
  readonly cas: CasReel;
  readonly explication: readonly PassageExplique[];
  readonly methode: { readonly mode: string; readonly aCopier: string };
  readonly limites: readonly string[];
  readonly sources: readonly SourceDatee[];
}
