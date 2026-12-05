import { texte } from '../texte/i18n';

export type EtatEnvoiLibre =
  | 'envoi'
  | 'enregistre'
  | 'attente_reseau'
  | 'attente_limite'
  | 'ecran_non_servi'
  | 'seance_non_demarree'
  | 'seance_terminee'
  | 'phase_fermee'
  | 'echec'
  | 'vide';

export const ETATS_EN_FILE: readonly string[] = [
  'attente_reseau',
  'attente_limite',
  'ecran_non_servi',
];

const ETATS_REFUSES: readonly string[] = [
  'seance_non_demarree',
  'seance_terminee',
  'phase_fermee',
  'echec',
];

export function estLuParLeFormateur(etat: string): boolean {
  return etat === 'enregistre' || ETATS_EN_FILE.includes(etat);
}

const CAUSE_DU_REFUS: Readonly<Record<string, string>> = {
  seance_terminee: 'refus-seance-terminee',
  phase_fermee: 'refus-phase-fermee',
};

export function estUnRefus(etat: string | undefined): boolean {
  return etat !== undefined && ETATS_REFUSES.includes(etat);
}

export function causeDuRefusLu(refus: string): string {
  return texte(CAUSE_DU_REFUS[refus] ?? 'refus-modification');
}
