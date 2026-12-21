export type EffetMesure = 'aide' | 'sans-effet' | 'dessert' | 'depend';

export interface Etude {
  readonly titre: string;
  readonly lien: `https://arxiv.org/abs/${string}`;
  readonly date: string;
  readonly modeles: string;
}

export interface Preuve {
  readonly etude: Etude;
  readonly chiffre: string;
  readonly mesure: string;
  readonly limite: string;
}

export interface OptionDePari {
  readonly nom: string;
  readonly texte?: string;
}

export interface QuestionAOptions {
  readonly intitule: string;
  readonly options: readonly OptionDePari[];
  readonly juste: number;
}

export interface Intervalle {
  readonly min: number;
  readonly max: number;
}

export interface Curseur {
  readonly intitule: string;
  readonly bornes: Intervalle;
  readonly pas: number;
  readonly depart: number;
  readonly unite: string;
  readonly mesure: Intervalle;
  readonly accepte: Intervalle;
}

export interface Replique {
  readonly de: 'lecteur' | 'ia';
  readonly texte: string;
}

interface Mise {
  readonly situation: string;
  readonly echange?: readonly Replique[];
  readonly piece?: { readonly titre: string; readonly texte: string };
}

interface PariCommun extends Mise {
  readonly pratique: string;
  readonly nom: string;
  readonly effet: EffetMesure;
  readonly lecon: string;
  readonly preuves: readonly Preuve[];
}

export interface RefaireAOptions extends Mise {
  readonly questions: readonly QuestionAOptions[];
}

export interface RefaireAuCurseur extends Mise {
  readonly curseur: Curseur;
}

export interface PariAOptions extends PariCommun, RefaireAOptions {
  readonly forme: 'duel' | 'devine' | 'cas' | 'replique' | 'cadrans' | 'inspection';
  readonly refaire: RefaireAOptions;
}

export interface PariAuCurseur extends PariCommun, RefaireAuCurseur {
  readonly forme: 'curseur';
  readonly refaire: RefaireAuCurseur;
}

export type Pari = PariAOptions | PariAuCurseur;

export type IssueDUnPari = 'confirme' | 'dementi';

export type DecisionDuLecteur = 'garde' | 'change';
