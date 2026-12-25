import type { Hypothese } from './hypotheses/hypothese.model';

export type Note = `${number}`;

export interface SourceDatee {
  readonly titre: string;
  readonly lien: string;
  readonly date: string;
  readonly nature: 'publie' | 'consulte';
}

export interface TableauDeMesures {
  readonly legende: string;
  readonly sujet: string;
  readonly noms: readonly string[];
  readonly lignes: readonly { readonly intitule: string; readonly notes: readonly Note[] }[];
}

export interface PassageExplique {
  readonly titre: string;
  readonly paragraphes: readonly string[];
  readonly points?: readonly string[];
  readonly tableau?: TableauDeMesures;
  readonly saisie?: 'vos-chiffres';
}

export interface CasReel {
  readonly titre: string;
  readonly date: string;
  readonly avant: readonly string[];
  readonly piece: { readonly titre: string; readonly texte: string };
  readonly apres: readonly string[];
  readonly lien: { readonly libelle: string; readonly adresse: string };
}

interface ContenuCommun {
  readonly titre: string;
  readonly accroche: string;
  readonly promesses: readonly string[];
  readonly methode: { readonly mode: string; readonly aCopier: string };
  readonly limites: readonly string[];
}

export interface FormationACasReel extends ContenuCommun {
  readonly cas: CasReel;
  readonly explication: readonly PassageExplique[];
  readonly sources: readonly SourceDatee[];
  readonly hypotheses?: undefined;
}

export interface NiveauDeFormation extends ContenuCommun {
  readonly hypotheses: readonly Hypothese[];
  readonly cas?: undefined;
  readonly explication?: undefined;
  readonly sources?: undefined;
}

export type ContenuDeFormation = FormationACasReel | NiveauDeFormation;
