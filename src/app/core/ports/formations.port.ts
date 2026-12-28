import type {
  BilanEtudiantResponseDto,
  ControlSessionRequestDto,
  EvaluerFeuilleRequestDto,
  FreeResponseResponseDto,
  FreeResponseSavedResponseDto,
  IncidentEntryDto,
  JoinSessionRequestDto,
  JoinSessionResponseDto,
  OpenSessionResponseDto,
  RappelsResponseDto,
  RapportParticipantResponseDto,
  RegleDeNotationResponseDto,
  SaisieBruteDeTableauDto,
  SaveFreeResponseRequestDto,
  SessionParticipantResponseDto,
  SessionResultsResponseDto,
  StrategiesDefiResponseDto,
  SubmitAnswerRequestDto,
  SubmitDefiRequestDto,
  SubmitProductionRequestDto,
  SubmitProductionResponseDto,
  TeacherAnnotationResponseDto,
  TentativeEnigmeResponseDto,
  TenterEnigmeRequestDto,
} from '../../../../contrat/types.gen';
import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import { type LimiteDeDebit, messageDeLaLimite } from '../models/limite-de-debit';
import type {
  CoursContent,
  DerouleCours,
  EtatParticipant,
  EtatPulse,
  FeuilleEvaluee,
  SortiesMachine,
  TableauEvalue,
} from '../../../cours/content/types';
import type { Reglages } from '../../../cours/runtime/blocks/rendu/animation';
import type { SpacedQuestionPublique } from '../../../cours/runtime/blocks/donnees-publiques';
import type { CorrectionServie } from '../../../cours/runtime/blocks/retours';
import type {
  EvaluationDeFeuille,
  EvaluationDeTableau,
  ProgressionDesEnigmes,
  StrategieServie,
  SyntheseConcept,
  VerdictDeTentative,
} from '../../../cours/runtime/blocks/retours';

export type { StrategieServie, SyntheseConcept };

export type ValeurReponse = number | string;

export interface LivretDuCours {
  version: number;
  sujet: CoursContent;
  corrige: DerouleCours;
}

export type SeanceOuverte = OpenSessionResponseDto;
export type CommandePilotage = ControlSessionRequestDto;
export type VerdictProduction = SubmitProductionResponseDto;
export type VerdictTentative = TentativeEnigmeResponseDto;
export type StrategiesDuDefi = StrategiesDefiResponseDto;
export type RappelsDus = RappelsResponseDto;
export type ProductionEtudiante = SubmitProductionRequestDto;
export type TentativeEnigme = TenterEnigmeRequestDto;
export type DemandeDeFeuille = EvaluerFeuilleRequestDto;
export type SaisieDeTableau = SaisieBruteDeTableauDto;
export type TentativeDefi = SubmitDefiRequestDto;
export type InscriptionParticipant = JoinSessionRequestDto;
export type Rattachement = JoinSessionResponseDto;
export type ReponseEtudiant = SubmitAnswerRequestDto;
export type ReponseLibreEtudiant = SaveFreeResponseRequestDto;
export type ReponseLibreEnregistree = FreeResponseSavedResponseDto;
export type AnnotationFormateur = TeacherAnnotationResponseDto;
export type ReponseLibreFormateur = FreeResponseResponseDto;
export type ParticipantDeSeance = SessionParticipantResponseDto;
export type RegleNotation = RegleDeNotationResponseDto;
export type IncidentEtudiant = IncidentEntryDto;
export type ParticipantRapporte = RapportParticipantResponseDto;
export type RapportSeance = SessionResultsResponseDto;

export type RetourServi = Omit<CorrectionServie, 'secondEssaiJuste' | 'leconServie'>;

export interface VerdictReponse {
  reussite: boolean | null;
  libelleConfusion: string | null;
  correction?: RetourServi;
}

export type MotifRefusRattachement =
  | 'code-inconnu'
  | 'seance-complete'
  | 'seance-terminee'
  | 'place-deja-prise'
  | 'participant-evince'
  | 'rattachement-impossible';

abstract class RefusDuServeur<M extends string> extends Error {
  protected constructor(
    nom: string,
    readonly motif: M,
    readonly statut: number,
    readonly limite: LimiteDeDebit | null,
    messageDuMotif: string,
  ) {
    super(limite === null ? messageDuMotif : messageDeLaLimite(limite));
    this.name = nom;
  }
}

export function limiteDuRefus(erreur: unknown): LimiteDeDebit | null {
  return erreur instanceof RefusDuServeur ? erreur.limite : null;
}

const MESSAGES_REFUS_RATTACHEMENT: Readonly<Record<MotifRefusRattachement, string>> = {
  'code-inconnu': $localize`:cours.refusCodeInconnu|@@coursRefusCodeInconnu:Code inconnu\u00a0: vérifiez-le.`,
  'seance-complete': $localize`:cours.refusSeanceComplete|@@coursRefusSeanceComplete:Séance complète\u00a0: prévenez votre formateur.`,
  'seance-terminee': $localize`:cours.refusSeanceTerminee|@@coursRefusSeanceTerminee:Séance terminée.`,
  'place-deja-prise': $localize`:cours.refusPlaceDejaPrise|@@coursRefusPlaceDejaPrise:Place ouverte sur un autre appareil\u00a0: demandez à votre formateur de la libérer.`,
  'participant-evince': $localize`:cours.refusParticipantEvince|@@coursRefusParticipantEvince:Votre formateur vous a retiré de la séance.`,
  'rattachement-impossible': $localize`:cours.refusRattachementImpossible|@@coursRefusRattachementImpossible:Le rattachement à la séance a échoué.`,
};

export type MotifRefusSurLePoste = 'seance-complete' | 'graine-reprise' | 'action-impossible';

export const MESSAGES_REFUS_SUR_LE_POSTE: Readonly<Record<MotifRefusSurLePoste, string>> = {
  'seance-complete': $localize`:cours.refusPosteSeanceComplete|@@coursRefusPosteSeanceComplete:La séance est complète\u00a0: libérez une place avant de réadmettre ce poste.`,
  'graine-reprise': $localize`:cours.refusPosteGraineReprise|@@coursRefusPosteGraineReprise:Le sujet de ce poste a été attribué à un autre poste depuis son éviction\u00a0: la réadmission est impossible.`,
  'action-impossible': $localize`:cours.refusPosteActionImpossible|@@coursRefusPosteActionImpossible:L’action sur ce poste n’a pas abouti\u00a0: réessayez.`,
};

export class ActionSurLePosteRefusee extends RefusDuServeur<MotifRefusSurLePoste> {
  constructor(motif: MotifRefusSurLePoste, statut: number) {
    super('ActionSurLePosteRefusee', motif, statut, null, MESSAGES_REFUS_SUR_LE_POSTE[motif]);
  }
}

export class RattachementRefuse extends RefusDuServeur<MotifRefusRattachement> {
  constructor(motif: MotifRefusRattachement, statut: number, limite: LimiteDeDebit | null = null) {
    super('RattachementRefuse', motif, statut, limite, MESSAGES_REFUS_RATTACHEMENT[motif]);
  }
}

export type MotifRefusSujet = 'cours-modifie' | 'sujet-indisponible';

const MESSAGES_REFUS_SUJET: Readonly<Record<MotifRefusSujet, string>> = {
  'cours-modifie': $localize`:cours.refusCoursModifie|@@coursRefusCoursModifie:Cours modifié\u00a0: prévenez votre formateur.`,
  'sujet-indisponible': $localize`:cours.refusSujetIndisponible|@@coursRefusSujetIndisponible:Le sujet de la séance n’a pas pu être chargé.`,
};

export class SujetRefuse extends RefusDuServeur<MotifRefusSujet> {
  constructor(motif: MotifRefusSujet, statut: number, limite: LimiteDeDebit | null = null) {
    super('SujetRefuse', motif, statut, limite, MESSAGES_REFUS_SUJET[motif]);
  }
}

export type MotifRefusReponse =
  | 'reseau'
  | 'deja-repondue'
  | 'seance-non-demarree'
  | 'seance-terminee'
  | 'ecran-non-servi'
  | 'phase-fermee'
  | 'enigme-verrouillee'
  | 'tentatives-epuisees'
  | 'reprises-epuisees'
  | 'production-vide'
  | 'saisie-non-numerique'
  | 'evince'
  | 'refusee';

const MESSAGES_REFUS_REPONSE: Readonly<Record<MotifRefusReponse, string>> = {
  reseau: $localize`:cours.reponseReseau|@@coursReponseReseau:Réponse gardée, envoi en attente.`,
  'deja-repondue': $localize`:cours.reponseDejaRepondue|@@coursReponseDejaRepondue:Réponse déjà enregistrée.`,
  'seance-non-demarree': $localize`:cours.reponseSeanceNonDemarree|@@coursReponseSeanceNonDemarree:La séance n’a pas encore démarré\u00a0: votre réponse n’a pas été enregistrée.`,
  'seance-terminee': $localize`:cours.reponseSeanceTerminee|@@coursReponseSeanceTerminee:Séance terminée\u00a0: votre réponse n’a pas été enregistrée.`,
  'ecran-non-servi': $localize`:cours.reponseEcranNonServi|@@coursReponseEcranNonServi:Cet écran n’est pas encore ouvert`,
  'phase-fermee': $localize`:cours.reponsePhaseFermee|@@coursReponsePhaseFermee:Le vote est fermé pour cette question`,
  'enigme-verrouillee': $localize`:cours.reponseEnigmeVerrouillee|@@coursReponseEnigmeVerrouillee:Verrouillée\u00a0: l’énigme précédente l’ouvrira`,
  'tentatives-epuisees': $localize`:cours.reponseTentativesEpuisees|@@coursReponseTentativesEpuisees:Tentatives épuisées\u00a0: énigme suivante, sans fragment`,
  'reprises-epuisees': $localize`:cours.reponseReprisesEpuisees|@@coursReponseReprisesEpuisees:Trois envois faits\u00a0: le dernier compte.`,
  'production-vide': $localize`:cours.reponseProductionVide|@@coursReponseProductionVide:Saisissez au moins une valeur ou choisissez «\u00a0Je ne sais pas\u00a0»`,
  'saisie-non-numerique': $localize`:cours.reponseSaisieNonNumerique|@@coursRuntimeSaisieNonNumerique:Saisissez un nombre — la virgule décimale est acceptée`,
  evince: $localize`:cours.reponseEvince|@@coursReponseEvince:Poste retiré\u00a0: votre réponse n’a pas été enregistrée.`,
  refusee: $localize`:cours.reponseRefusee|@@coursReponseRefusee:Réponse refusée\u00a0: prévenez votre formateur.`,
};

export class ReponseRefusee extends RefusDuServeur<MotifRefusReponse> {
  constructor(motif: MotifRefusReponse, statut: number, limite: LimiteDeDebit | null = null) {
    super('ReponseRefusee', motif, statut, limite, MESSAGES_REFUS_REPONSE[motif]);
  }
}

export type MotifRefusReponseLibre =
  | 'reseau'
  | 'seance-non-demarree'
  | 'seance-terminee'
  | 'ecran-non-servi'
  | 'phase-fermee'
  | 'refusee';

export class ReponseLibreRefusee extends RefusDuServeur<MotifRefusReponseLibre> {
  constructor(motif: MotifRefusReponseLibre, statut: number, limite: LimiteDeDebit | null = null) {
    super(
      'ReponseLibreRefusee',
      motif,
      statut,
      limite,
      `Réponse libre refusée : ${motif} (statut ${statut})`,
    );
  }
}

export type RetourBrique =
  | {
      readonly kind: 'verdict-reponse';
      readonly questionId: string;
      readonly correcte: boolean;
      readonly libelleConfusion: string | null;
      readonly correction?: CorrectionServie;
    }
  | {
      readonly kind: 'verdict-production';
      readonly questionId: string;
      readonly correcte: boolean;
      readonly score: number;
      readonly correction?: CorrectionServie;
      readonly details: readonly {
        readonly cle: string;
        readonly juste: boolean;
        readonly libelleConfusion: string | null;
      }[];
      readonly neSaitPas: boolean;
    }
  | ({ readonly kind: 'tentative' } & VerdictDeTentative)
  | ({ readonly kind: 'progression-enigmes' } & ProgressionDesEnigmes)
  | {
      readonly kind: 'strategies';
      readonly defiId: string;
      readonly strategies: readonly StrategieServie[];
    }
  | {
      readonly kind: 'rappels';
      readonly questions: readonly SpacedQuestionPublique[];
    }
  | { readonly kind: 'deja-repondu'; readonly questionId: string }
  | { readonly kind: 'machine-evaluee'; readonly sorties: SortiesMachine }
  | ({ readonly kind: 'feuille-evaluee'; readonly planId: string } & EvaluationDeFeuille)
  | ({ readonly kind: 'tableau-evalue'; readonly planId: string } & EvaluationDeTableau)
  | {
      readonly kind: 'refus';
      readonly motif: MotifRefusReponse;
      readonly message: string;
    };

export interface FichierTelecharge {
  readonly nom: string;
  readonly contenu: Blob;
}

export type MotifRefusPieceJointe = 'retenue' | 'indisponible';

export class PieceJointeRefusee extends RefusDuServeur<MotifRefusPieceJointe> {
  constructor(motif: MotifRefusPieceJointe, statut: number, limite: LimiteDeDebit | null = null) {
    super(
      'PieceJointeRefusee',
      motif,
      statut,
      limite,
      `Pièce jointe refusée : ${motif} (statut ${statut})`,
    );
  }
}

export type BilanDeSeance = BilanEtudiantResponseDto;

export type MotifRefusBilan = 'effacee' | 'indisponible';

const MESSAGES_REFUS_BILAN: Readonly<Record<MotifRefusBilan, string>> = {
  effacee: $localize`:cours.bilanEfface|@@coursBilanEfface:Cette séance est terminée et effacée.`,
  indisponible: $localize`:cours.bilanIndisponible|@@coursBilanIndisponible:Votre bilan n’a pas pu être chargé.`,
};

export class BilanRefuse extends RefusDuServeur<MotifRefusBilan> {
  constructor(motif: MotifRefusBilan, statut: number, limite: LimiteDeDebit | null = null) {
    super('BilanRefuse', motif, statut, limite, MESSAGES_REFUS_BILAN[motif]);
  }
}

export interface FormationsPort {
  ouvrirSeance(courseSlug: string, options?: { capacite?: number }): Observable<SeanceOuverte>;
  lireDeroule(sessionId: string): Observable<DerouleCours>;
  telechargerPieceJointeDuDeroule(
    sessionId: string,
    ecranId: string,
  ): Observable<FichierTelecharge>;
  lireLivret(courseSlug: string): Observable<LivretDuCours>;
  lireSujet(sessionId: string, jeton: string): Observable<CoursContent>;
  telechargerPieceJointe(
    sessionId: string,
    jeton: string,
    ecranId: string,
  ): Observable<FichierTelecharge>;
  demarrer(sessionId: string): Observable<void>;
  piloter(sessionId: string, commande: CommandePilotage): Observable<void>;
  cloturer(sessionId: string): Observable<void>;
  lireResultats(sessionId: string): Observable<RapportSeance>;
  exporterBilan(sessionId: string): Observable<RapportSeance>;
  telechargerRapportCsv(sessionId: string): Observable<FichierTelecharge>;
  lireAnnotations(sessionId: string): Observable<{ annotations: readonly AnnotationFormateur[] }>;
  enregistrerAnnotation(
    sessionId: string,
    annotation: Pick<AnnotationFormateur, 'screenId' | 'note'>,
  ): Observable<AnnotationFormateur>;
  lireReponsesLibres(
    sessionId: string,
  ): Observable<{ responses: readonly ReponseLibreFormateur[] }>;
  lireParticipants(sessionId: string): Observable<{ participants: readonly ParticipantDeSeance[] }>;
  rejoindre(code: string, inscription: InscriptionParticipant): Observable<Rattachement>;
  repondre(sessionId: string, jeton: string, reponse: ReponseEtudiant): Observable<VerdictReponse>;
  reprendre(sessionId: string, jeton: string, reponse: ReponseEtudiant): Observable<VerdictReponse>;
  enregistrerReponseLibre(
    sessionId: string,
    jeton: string,
    reponse: ReponseLibreEtudiant,
  ): Observable<ReponseLibreEnregistree>;
  signalerIncidents(
    sessionId: string,
    jeton: string,
    incidents: readonly IncidentEtudiant[],
  ): Observable<void>;
  envoyerProduction(
    sessionId: string,
    jeton: string,
    production: ProductionEtudiante,
  ): Observable<VerdictProduction>;
  tenterEnigme(
    sessionId: string,
    jeton: string,
    parcoursId: string,
    tentative: TentativeEnigme,
  ): Observable<VerdictTentative>;
  evaluerMachine(
    sessionId: string,
    jeton: string,
    ecranId: string,
    reglages: Reglages,
  ): Observable<SortiesMachine>;
  evaluerTableau(
    sessionId: string,
    jeton: string,
    planId: string,
    saisies: readonly SaisieDeTableau[],
  ): Observable<TableauEvalue>;
  evaluerFeuille(
    sessionId: string,
    jeton: string,
    planId: string,
    demande: DemandeDeFeuille,
  ): Observable<FeuilleEvaluee>;
  declarerJalon(
    sessionId: string,
    jeton: string,
    sondageId: string,
    etat: EtatPulse,
  ): Observable<void>;
  lireRappels(sessionId: string, jeton: string): Observable<RappelsDus>;
  envoyerDefi(
    sessionId: string,
    jeton: string,
    defiId: string,
    tentative: TentativeDefi,
  ): Observable<StrategiesDuDefi>;
  lireStrategies(sessionId: string, jeton: string, defiId: string): Observable<StrategiesDuDefi>;
  lireMonEtat(sessionId: string, jeton: string): Observable<EtatParticipant>;
  lireBilan(sessionId: string, jeton: string): Observable<BilanDeSeance>;
  telechargerBilan(sessionId: string, jeton: string): Observable<FichierTelecharge>;
  lireSyntheseRappels(sessionId: string): Observable<{ concepts: readonly SyntheseConcept[] }>;
  evincerParticipant(sessionId: string, participantId: string): Observable<void>;
  readmettreParticipant(sessionId: string, participantId: string): Observable<void>;
  libererPoste(sessionId: string, participantId: string): Observable<void>;
}

export const FORMATIONS_PORT = new InjectionToken<FormationsPort>('FORMATIONS_PORT');
