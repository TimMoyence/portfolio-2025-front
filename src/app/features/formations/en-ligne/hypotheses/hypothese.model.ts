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

export interface OptionDHypothese {
  readonly nom: string;
  readonly texte?: string;
}

export interface QuestionAOptions {
  readonly intitule: string;
  readonly options: readonly OptionDHypothese[];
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
  readonly signature?: string;
  readonly texte: string;
}

interface Mise {
  readonly situation: string;
  readonly echange?: readonly Replique[];
  readonly piece?: { readonly titre: string; readonly texte: string };
}

export type NatureDuReleve = 'mesure' | 'pratique' | 'reponse';

interface HypotheseCommun extends Mise {
  readonly pratique: string;
  readonly nom: string;
  readonly effet: EffetMesure;
  readonly montre?: Exclude<NatureDuReleve, 'mesure'>;
  readonly lecon: string;
  readonly preuves: readonly Preuve[];
}

export interface RefaireAOptions extends Mise {
  readonly questions: readonly QuestionAOptions[];
}

export interface RefaireAuCurseur extends Mise {
  readonly curseur: Curseur;
}

export interface HypotheseAOptions extends HypotheseCommun, RefaireAOptions {
  readonly forme: 'duel' | 'devine' | 'cas' | 'replique' | 'cadrans' | 'inspection';
  readonly refaire: RefaireAOptions;
}

export interface HypotheseAuCurseur extends HypotheseCommun, RefaireAuCurseur {
  readonly forme: 'curseur';
  readonly refaire: RefaireAuCurseur;
}

export type Hypothese = HypotheseAOptions | HypotheseAuCurseur;

export type IssueDUneHypothese = 'confirme' | 'dementi';

export type DecisionDuLecteur = 'garde' | 'change';

export type Issues = Readonly<Record<string, IssueDUneHypothese>>;

export type Decisions = Readonly<Record<string, DecisionDuLecteur>>;
