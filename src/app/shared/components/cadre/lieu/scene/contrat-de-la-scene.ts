export type Sources = readonly [apercu: string, grande: string];

export interface ProjetEnScene {
  readonly cle: string;
  readonly cote: 1 | -1;
  readonly ecran?: Sources;
  readonly telephone?: Sources;
  readonly trio?: readonly Sources[];
}

export interface PodiumEnScene {
  readonly cle: string;
  readonly sources: Sources;
  readonly ratio: number;
}

export interface TextesDeLaScene {
  readonly titre: { readonly large: readonly string[]; readonly etroit: readonly string[] };
  readonly nom: string;
  readonly duel: readonly { readonly rang: string; readonly consigne: string }[];
}

export type NomDeVue =
  'travaux' | 'creer' | 'apprendre' | 'journal' | 'tim' | 'contact' | 'diagnostic';

export interface VueDePage {
  readonly page: string;
  readonly lueur: number;
}

export interface VueDuRecit {
  readonly chapitre: number;
  readonly passage: number;
  readonly lecture: number;
}

export const RONDE = 'ronde';

export interface PlaceDeLaRonde {
  readonly cle: string;
  readonly milieu: number;
  readonly bas: number;
  readonly largeur: number;
  readonly hauteur: number;
}

export interface VueDeLaRonde extends VueDePage {
  readonly fiche: string;
  readonly places: readonly PlaceDeLaRonde[];
}

export type PointDeVue = VueDePage | VueDuRecit | VueDeLaRonde;

export const estUnePage = (vue: PointDeVue): vue is VueDePage => 'page' in vue;

export const estLaRonde = (vue: PointDeVue): vue is VueDeLaRonde => 'places' in vue;

export interface ReglagesDeLaScene {
  readonly toile: HTMLCanvasElement;
  readonly projets: readonly ProjetEnScene[];
  readonly ronde: readonly PodiumEnScene[];
  readonly textes: TextesDeLaScene;
  readonly calme: boolean;
  readonly pointDeVue: () => PointDeVue;
  readonly masquee: () => boolean;
}

export interface SceneDuLieu {
  readonly ecrireLeNom: (nom: string) => void;
  readonly dresserLePodium: (podium: PodiumEnScene) => void;
  readonly reveiller: () => void;
  readonly choisirLaConsigne: (rang: number | null) => void;
  readonly consigneSous: (evenement: MouseEvent) => number | null;
  readonly arreter: () => void;
}
