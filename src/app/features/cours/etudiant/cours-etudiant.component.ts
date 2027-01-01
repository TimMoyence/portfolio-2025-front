import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import {
  REGIMES_DE_VERROU,
  type CoursContent,
  type EcranContent,
  type EtatParticipant,
  type EtatPulse,
  type PacingMode,
  type PilotageEcran,
  type RegimeVerrou,
  type ValeurProduction,
} from '../../../../cours/content/types';
import type { Deck } from '../../../../cours/runtime/core/ecran/deck';
import { createDeck } from '../../../../cours/runtime/core/ecran/deck';
import { texte } from '../../../../cours/runtime/core/texte/i18n';
import type { Identity } from '../../../../cours/runtime/core/participant/identity';
import {
  clearIdentity,
  lireSecretDeReprise,
  memoriserSecretDeReprise,
  saveIdentity,
} from '../../../../cours/runtime/core/participant/identity';
import type { Lock } from '../../../../cours/runtime/core/reseau/lock';
import { createLock } from '../../../../cours/runtime/core/reseau/lock';
import {
  abandonnerLaFile,
  type EnvoiReponse,
  type NatureEnvoi,
} from '../../../../cours/runtime/core/reseau/queue';
import { BilanDeSeanceComponent } from './bilan-de-seance.component';
import type { Brouillons } from '../../../../cours/runtime/core/participant/storage';
import {
  creerBrouillons,
  purgerLesAutresBrouillons,
} from '../../../../cours/runtime/core/participant/storage';
import {
  refusDuFlux,
  type EtatSession,
  type RaisonDeFin,
  type RefusDuFlux,
  type StatutSession,
  type Sync,
} from '../../../../cours/runtime/core/reseau/sync';
import {
  bornerEntre,
  estMembre,
  estObjet,
  objet,
} from '../../../../cours/runtime/core/texte/valeurs';
import { dureeMonotoneDepuis, instantMonotone } from '../../../../cours/runtime/core/saisie/duree';
import { cheminDuPupitre, COURS_EN_SEANCE } from '../../../core/config/cours-en-seance';
import { versLaConnexion } from '../../../core/guards/vers-la-connexion';
import { getApiFormationsUrl } from '../../../core/http/api-config';
import { pleinEcranDeLaPage } from '../../../shared/slides/deck/plein-ecran/plein-ecran-de-la-page';
import type {
  IncidentEtudiant,
  MotifRefusRattachement,
  MotifRefusReponse,
  MotifRefusSujet,
  Rattachement,
  ReponseEtudiant,
  RetourBrique,
  ValeurReponse,
} from '../../../core/ports/formations.port';
import {
  BilanRefuse,
  FORMATIONS_PORT,
  limiteDuRefus,
  RattachementRefuse,
  ReponseRefusee,
  SujetRefuse,
} from '../../../core/ports/formations.port';
import {
  ajouterRetours,
  avecLesLeconsServies,
  retourDuSecondEssai,
  questionsAuVerdictRetenu,
  remplacerRetour,
  retirerLesRefus,
  retourDeProduction,
  retourDeRefus,
  retourDeReponse,
  retourDeTentative,
  retoursDeLEtat,
  verdictsServis,
} from '../../../core/adapters/formations/retours-brique';
import type { EvenementBrique } from '../../../shared/slides/session/contrat-hote';
import {
  ecranAuRang,
  ecranDIdentifiant,
  ecranDuRappel,
  ecransDesIdentifiants,
  minutesRestantes,
  identifiantPorte,
} from '../../../shared/slides/session/lecture-ecran';
import { memeValeur } from '../../../shared/slides/session/reprise/reinjection';
import type { LimiteDeDebit } from '../../../core/models/limite-de-debit';
import {
  type EtatEnvoiLibre,
  ETATS_EN_FILE,
} from '../../../../cours/runtime/core/envoi/etat-libre';
import {
  cleDeReponseLibre,
  EnvoisDeSeanceService,
  type ReflexionRefusee,
} from '../../../shared/slides/session/activite/envois-de-seance.service';
import {
  CoursPresentationComponent,
  type TelechargementDePieceJointe,
} from '../../../shared/slides/session/cours-presentation.component';
import { aUnePresentation, presentationDe } from '../../../shared/slides/visual/presentation-v2';
import { CREATEUR_FLUX } from '../cours-flux.token';
import { directDeLEcranCourant } from '../direct-de-l-ecran';
import { suivreLaDestruction } from '../lecture-suivie';

type EtatEtudiant = 'code' | 'rattachement' | 'chargement' | 'sujet-refuse' | 'seance';

const STATUT_INTROUVABLE = 404;

type VueDeSeance =
  | 'evince'
  | 'libere'
  | 'bilan'
  | 'echec-ecran'
  | 'refus'
  | 'attente'
  | 'chargement'
  | 'ecran-ferme'
  | 'ecran';

type MotifEchec = MotifRefusRattachement | 'code-invalide' | 'identite-refusee';

type EvenementDe<K extends EvenementBrique['kind']> = Extract<EvenementBrique, { kind: K }>;

type DemandeDEvaluation = EvenementDe<
  'evaluation-machine' | 'evaluation-feuille' | 'evaluation-tableau'
>;

interface RefusAffiche {
  readonly motif: MotifRefusSujet;
  readonly message: string;
}

interface RefusDeReponse {
  readonly motif: MotifRefusReponse;
  readonly message: string;
}

interface Envoi {
  readonly nature: NatureEnvoi;
  readonly questionId: string;
  readonly valeur: unknown;
  readonly dureeMs: number;
}

type IssueDeLEnvoi = 'transmise' | { readonly limitee: boolean };

interface VerdictRetenu {
  readonly screenId: string;
  readonly pilotage: PilotageEcran | undefined;
}

const MESSAGE_CODE = $localize`:cours.codeInvalide|@@coursCodeInvalide:Le code compte quatre chiffres.`;
const MESSAGE_IDENTITE = $localize`:cours.identiteRefusee|@@coursIdentiteRefusee:Vérifiez prénom, nom et adresse e-mail.`;
const MESSAGE_ECHEC = $localize`:cours.rattachementEchec|@@coursRattachementEchec:Connexion impossible\u00a0: prévenez votre formateur.`;
const SEANCE_CLOSE: RefusDeReponse = {
  motif: 'seance-terminee',
  message: new ReponseRefusee('seance-terminee', 0).message,
};
const PLACE_REPRISE: RefusDeReponse = {
  motif: 'evince',
  message: new ReponseRefusee('evince', 0).message,
};
const REFUS_D_UNE_PLACE_PERDUE: readonly MotifRefusReponse[] = ['refusee', 'evince'];
const REFLEXION_PERDUE: RefusDeReponse = {
  motif: 'refusee',
  message: $localize`:cours.reflexionPerdue|@@coursReflexionPerdue:Votre réflexion n’a pas été enregistrée.`,
};
const MESSAGE_ECRAN_ECHEC = $localize`:cours.ecranChargementEchec|@@coursEcranChargementEchec:L’écran n’a pas pu être chargé.`;
const MESSAGE_ECRAN_LIMITE = $localize`:cours.ecranLimite|@@coursEcranLimite:L’écran arrive…`;

const MOTIF_CODE = /^\d{4}$/;
const ESPACES = /\s+/g;
const DELAI_MINIMUM_FORMULAIRE_MS = 1_200;
const UNE_MINUTE_MS = 60_000;
const BRIQUE_DE_RAPPEL = 'fp-spaced';
const BRIQUE_DE_DEFI = 'fp-challenge';
const MOTIFS_DE_RESYNCHRONISATION: readonly MotifRefusReponse[] = [
  'tentatives-epuisees',
  'enigme-verrouillee',
];

function normaliserCode(saisi: string): string | null {
  const compact = saisi.replace(ESPACES, '');
  return MOTIF_CODE.test(compact) ? compact : null;
}

function lireRefus(erreur: unknown): RefusAffiche {
  const refus = erreur instanceof SujetRefuse ? erreur : new SujetRefuse('sujet-indisponible', 0);
  return { motif: refus.motif, message: refus.message };
}

function echecDeLaRelecture(erreur: unknown): RefusAffiche {
  const refus = lireRefus(erreur);
  if (limiteDuRefus(erreur) !== null) {
    return { motif: refus.motif, message: MESSAGE_ECRAN_LIMITE };
  }
  return refus.motif === 'sujet-indisponible'
    ? { motif: refus.motif, message: MESSAGE_ECRAN_ECHEC }
    : refus;
}

function refusDe(erreur: unknown): ReponseRefusee {
  return erreur instanceof ReponseRefusee ? erreur : new ReponseRefusee('reseau', 0);
}

function doitSuivreLeFormateur(index: number, etat: EtatSession, bascule: boolean): boolean {
  if (etat.modeRythme === 'pilote') {
    return true;
  }
  const intervalle = etat.intervalleLibre;
  if (intervalle === null) {
    return bascule;
  }
  return index < intervalle.premier || index > intervalle.dernier;
}

function regimeDuContenu(contenu: unknown): RegimeVerrou | null {
  const regime = objet(contenu)?.['regime'];
  return estMembre(REGIMES_DE_VERROU, regime) ? regime : null;
}

function regimeDeLEcran(ecran: EcranContent): RegimeVerrou {
  const direct = regimeDuContenu(ecran.donnees);
  if (direct !== null) {
    return direct;
  }
  for (const donnees of Object.values(ecran.donnees ?? {})) {
    const indirect = regimeDuContenu(donnees);
    if (indirect !== null) {
      return indirect;
    }
    if (estObjet(donnees)) {
      const metadonnees = regimeDuContenu(donnees['metadonnees']);
      if (metadonnees !== null) {
        return metadonnees;
      }
    }
  }
  return 'ouvert';
}

function estEcranVerrouille(ecran: EcranContent | undefined): boolean {
  return ecran?.type === 'ecran-verrouille';
}

function sourceRevelee(ecran: EcranContent, pilotage: PilotageEcran | undefined): boolean {
  const etayageRevelateur = ecran.type === 'fp-worked' ? 0 : (pilotage?.etayage ?? 0);
  return (
    pilotage?.revele === true ||
    (pilotage?.explicationsDevoilees ?? 0) > 0 ||
    Math.max(pilotage?.etayageAtteint ?? 0, etayageRevelateur) > 0
  );
}

function explicationsEnRetard(ecran: EcranContent, pilotage: PilotageEcran | undefined): boolean {
  const servies = ecran.revelation?.explications?.length;
  return servies !== undefined && (pilotage?.explicationsDevoilees ?? 0) > servies;
}

@Component({
  selector: 'app-cours-etudiant',
  standalone: true,
  imports: [BilanDeSeanceComponent, CoursPresentationComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cours-etudiant">
      @switch (etat()) {
        @case ('chargement') {
          <div class="student-state" data-testid="etudiant-chargement" role="status">
            <span class="student-state__pulse" aria-hidden="true"></span>
            <div>
              <p
                class="student-state__kicker"
                i18n="cours.kickerPreparation|@@coursKickerPreparation"
              >
                Préparation de la séance
              </p>
              <p i18n="cours.chargementSujet|@@coursChargementSujet">Chargement de votre sujet…</p>
            </div>
          </div>
        }
        @case ('sujet-refuse') {
          @if (refusSujet(); as refus) {
            <p data-testid="etudiant-sujet-refuse" role="alert" [attr.data-motif]="refus.motif">
              {{ refus.message }}
            </p>
            @if (refus.motif === 'sujet-indisponible') {
              <button
                type="button"
                data-testid="etudiant-sujet-reessayer"
                (click)="reessayer()"
                i18n="cours.reessayerSujet|@@coursReessayerSujet"
              >
                Réessayer
              </button>
            }
          }
        }
        @case ('rattachement') {
          <div class="student-state" data-testid="etudiant-rattachement" role="status">
            <span class="student-state__pulse" aria-hidden="true"></span>
            <div>
              <p class="student-state__kicker" i18n="cours.kickerEntree|@@coursKickerEntree">
                Entrée dans la classe
              </p>
              <p i18n="cours.rattachement|@@coursRattachement">Connexion à la séance…</p>
            </div>
          </div>
        }
        @case ('seance') {
          <section class="student-session" data-testid="etudiant-seance">
            @if (sujet(); as cours) {
              <header class="student-session__head">
                <h2 data-testid="etudiant-titre">{{ cours.titre }}</h2>
                @if (!terminee()) {
                  <p class="student-progress" data-testid="etudiant-progression">
                    {{ indexEcran() + 1 }} / {{ cours.ecrans.length }}
                  </p>
                  <p class="student-progress" data-testid="etudiant-partie">{{ repere() }}</p>
                }
                <button
                  type="button"
                  class="btn btn-ghost student-session__plein-ecran"
                  data-testid="etudiant-plein-ecran"
                  [attr.aria-pressed]="pleinEcran.actif()"
                  (click)="pleinEcran.basculer()"
                >
                  @if (pleinEcran.actif()) {
                    <span i18n="cours.quitterPleinEcran|@@coursQuitterPleinEcran"
                      >Quitter le plein écran</span
                    >
                  } @else {
                    <span i18n="cours.pleinEcran|@@coursPleinEcran">Plein écran</span>
                  }
                </button>
              </header>
            }
            @switch (vueDeSeance()) {
              @case ('evince') {
                <p data-testid="etudiant-evince" role="alert" i18n="cours.evince|@@coursEvince">
                  Votre formateur vous a retiré de la séance.
                </p>
              }
              @case ('libere') {
                <p
                  data-testid="etudiant-poste-libere"
                  role="alert"
                  i18n="cours.posteLibere|@@coursPosteLibere"
                >
                  Votre place est passée sur un autre poste.
                </p>
              }
              @case ('bilan') {
                @if (sessionId(); as id) {
                  <app-bilan-de-seance
                    data-testid="etudiant-bilan"
                    [sessionId]="id"
                    [jeton]="jeton()"
                    [terminee]="terminee()"
                  />
                }
              }
              @case ('echec-ecran') {
                <p data-testid="etudiant-ecran-echec" role="alert">
                  {{ echecEcran()?.message }}
                </p>
              }
              @case ('ecran-ferme') {
                <p class="student-status" data-testid="etudiant-ecran-ferme" role="status">
                  {{ messageEcranFerme() }}
                </p>
              }
              @case ('refus') {
                @if (refusDuFlux(); as refus) {
                  @if (accesPerdu()) {
                    <p
                      class="student-status"
                      data-testid="etudiant-acces-perdu"
                      role="alert"
                      [attr.data-statut]="refus.statut"
                      i18n="cours.accesPerdu|@@coursAccesPerdu"
                    >
                      Accès expiré&nbsp;: redemandez le code à votre formateur.
                    </p>
                  } @else if (refus.motif === 'saturation') {
                    <p
                      class="student-status"
                      data-testid="etudiant-flux-refuse"
                      role="alert"
                      [attr.data-statut]="refus.statut"
                      [attr.data-motif]="refus.motif"
                      i18n="cours.fluxSature|@@coursFluxSature"
                    >
                      Reconnexion en cours…
                    </p>
                  } @else {
                    <p
                      class="student-status"
                      data-testid="etudiant-flux-refuse"
                      role="alert"
                      [attr.data-statut]="refus.statut"
                      [attr.data-motif]="refus.motif"
                      i18n="cours.fluxRefuse|@@coursFluxRefuse"
                    >
                      Reconnexion en cours…
                    </p>
                  }
                }
              }
              @case ('attente') {
                <p
                  class="student-status"
                  data-testid="etudiant-attente"
                  role="status"
                  i18n="cours.attenteDemarrage|@@coursAttenteDemarrage"
                >
                  La séance va bientôt commencer.
                </p>
              }
              @case ('chargement') {
                <p
                  class="student-status"
                  data-testid="etudiant-ecran-chargement"
                  role="status"
                  i18n="cours.chargementEcran|@@coursChargementEcran"
                >
                  Chargement de l’écran…
                </p>
              }
              @case ('ecran') {
                @if (ecranPresente(); as ecran) {
                  <div class="student-session__cadre" [hidden]="leconAffichee() !== null">
                    <app-cours-presentation
                      mode="etudiant"
                      [slide]="ecran"
                      [renvoi]="ecranRenvoye()"
                      [sessionId]="sessionId()"
                      [jeton]="jeton()"
                      [retours]="retoursAffiches()"
                      [direct]="direct()"
                      [brouillons]="brouillons()"
                      [telechargement]="telechargement()"
                      (evenement)="surEvenement($event)"
                    />
                  </div>
                  @if (leconAffichee(); as lecon) {
                    <div class="student-session__cadre" data-testid="etudiant-lecon">
                      <app-cours-presentation
                        mode="etudiant"
                        [slide]="lecon"
                        [sessionId]="sessionId()"
                        [jeton]="jeton()"
                      />
                    </div>
                    <button
                      type="button"
                      class="btn btn-teal"
                      data-testid="etudiant-lecon-fermer"
                      (click)="leconOuverte.set(null)"
                      i18n="cours.revenirALaQuestion|@@coursRevenirALaQuestion"
                    >
                      Revenir à la question
                    </button>
                  }
                }
              }
            }
            @if (navigationOuverte()) {
              <div class="student-session__navigation">
                @if (peutReculer() || bilanOuvert()) {
                  <button
                    type="button"
                    class="btn btn-ghost"
                    data-testid="etudiant-precedent"
                    (click)="reculer()"
                    i18n="cours.ecranPrecedent|@@coursEcranPrecedent"
                  >
                    Écran précédent
                  </button>
                }
                @if (peutAvancer() || (bilanPossible() && !bilanOuvert())) {
                  <button
                    type="button"
                    class="btn btn-teal"
                    data-testid="etudiant-suivant"
                    (click)="avancer()"
                    i18n="cours.ecranSuivant|@@coursEcranSuivant"
                  >
                    Écran suivant
                  </button>
                }
              </div>
            }
            @if (enAttente()) {
              @if (fileLimitee()) {
                <p
                  class="student-feedback"
                  data-testid="etudiant-hors-ligne"
                  role="status"
                  i18n="cours.fileLimitee|@@coursFileLimitee"
                >
                  Réponse gardée, envoi en attente.
                </p>
              } @else {
                <p
                  class="student-feedback"
                  data-testid="etudiant-hors-ligne"
                  role="status"
                  i18n="cours.horsLigne|@@coursHorsLigne"
                >
                  Hors ligne&nbsp;: réponse gardée.
                </p>
              }
            }
            @if (refusAffiche(); as refus) {
              <p
                class="student-feedback"
                data-testid="etudiant-reponse-refusee"
                role="alert"
                [attr.data-motif]="refus.motif"
              >
                {{ refus.message }}
              </p>
            }
            @if (reflexionEnAttente(); as etat) {
              <p
                class="student-feedback"
                data-testid="etudiant-reflexion-en-attente"
                role="status"
                [attr.data-etat]="etat"
              >
                @switch (etat) {
                  @case ('attente_limite') {
                    <span i18n="@@slideReflectionAttenteLimite"
                      >Réflexion gardée, envoi en attente.</span
                    >
                  }
                  @case ('attente_reseau') {
                    <span i18n="@@slideReflectionAttenteReseau"
                      >Hors ligne&nbsp;: réflexion gardée.</span
                    >
                  }
                  @default {
                    <span i18n="cours.reflexionEnAttente|@@coursReflexionEnAttente"
                      >Réflexion gardée, envoi en attente.</span
                    >
                  }
                }
              </p>
            }
            @if (fileRefusee()) {
              <p
                class="student-feedback"
                data-testid="etudiant-file-refusee"
                role="alert"
                i18n="cours.fileRefusee|@@coursFileRefusee"
              >
                Réponse non gardée&nbsp;: prévenez votre formateur.
              </p>
            }
          </section>
        }
        @default {
          <form class="student-entry" data-testid="etudiant-entree" (submit)="soumettre($event)">
            <div class="student-entry__intro tete-de-nuit theme-night">
              <p class="student-entry__kicker" i18n="cours.entreeKicker|@@coursEntreeKicker">
                Atelier · séance accompagnée
              </p>
              <h1 i18n="cours.entreeTitre|@@coursEntreeTitre">Rejoindre une séance</h1>
              <p class="student-entry__lead" i18n="cours.entreeIntro|@@coursEntreeIntro">
                Entrez le code donné par votre formateur.
              </p>
              <ol class="student-entry__steps">
                <li>
                  <span>01</span
                  ><span i18n="cours.entreeEtapeCode|@@coursEntreeEtapeCode"
                    >Je saisis le code de séance</span
                  >
                </li>
                <li>
                  <span>02</span
                  ><span i18n="cours.entreeEtapeIdentite|@@coursEntreeEtapeIdentite"
                    >Je renseigne mon prénom et mon nom</span
                  >
                </li>
                <li>
                  <span>03</span
                  ><span i18n="cours.entreeEtapeDemarrage|@@coursEntreeEtapeDemarrage"
                    >J’entre dans le cours quand le formateur démarre</span
                  >
                </li>
              </ol>
            </div>

            <div class="student-entry__fields">
              <div class="student-entry__field student-entry__field--code">
                <label for="etudiant-code" i18n="cours.code|@@coursCode">Code de la séance</label>
                <span class="student-entry__hint" i18n="cours.codeIndice|@@coursCodeIndice"
                  >4 chiffres affichés par le formateur</span
                >
                <input
                  id="etudiant-code"
                  name="code"
                  inputmode="numeric"
                  autocomplete="off"
                  required
                />
              </div>
              <div class="student-entry__field">
                <label for="etudiant-prenom" i18n="cours.prenom|@@coursPrenom">Prénom</label>
                <input id="etudiant-prenom" name="prenom" autocomplete="given-name" required />
              </div>
              <div class="student-entry__field">
                <label for="etudiant-nom" i18n="cours.nom|@@coursNom">Nom</label>
                <input id="etudiant-nom" name="nom" autocomplete="family-name" required />
              </div>
              <div class="student-entry__field student-entry__field--wide">
                <label for="etudiant-email" i18n="cours.email|@@coursEmail">Adresse e-mail</label>
                <span class="student-entry__hint" i18n="cours.emailIndice|@@coursEmailIndice"
                  >Pour retrouver votre place</span
                >
                <input
                  id="etudiant-email"
                  name="email"
                  type="email"
                  autocomplete="email"
                  required
                />
              </div>
            </div>
            <input name="website" type="text" tabindex="-1" autocomplete="off" hidden />
            <div class="student-entry__actions">
              <button
                type="submit"
                class="btn btn-teal"
                [disabled]="etat() === 'rattachement'"
                i18n="cours.rejoindre|@@coursRejoindre"
              >
                Entrer dans la séance <span aria-hidden="true">→</span>
              </button>
              <p
                class="student-entry__privacy"
                i18n="cours.entreeConfidentialite|@@coursEntreeConfidentialite"
              >
                Sans compte. Ces informations ne servent qu’à cette séance.
              </p>
              @if (retourFormateur(); as connexion) {
                <a
                  class="student-entry__privacy"
                  data-testid="etudiant-connexion-formateur"
                  [routerLink]="connexion"
                  i18n="cours.entreeConnexionFormateur|@@coursEntreeConnexionFormateur"
                  >Vous êtes formateur&nbsp;? Se connecter</a
                >
              }
            </div>
            @if (messageEchec(); as message) {
              <p data-testid="etudiant-echec" role="alert" [attr.data-motif]="motifEchec()">
                {{ message }}
              </p>
            }
          </form>
        }
      }
    </div>
  `,
})
export class CoursEtudiantComponent {
  readonly etat = signal<EtatEtudiant>('code');
  readonly motifEchec = signal<MotifEchec | null>(null);
  readonly messageEchec = signal<string | null>(null);
  readonly refusSujet = signal<RefusAffiche | null>(null);
  readonly sujet = signal<CoursContent | null>(null);
  readonly indexEcran = signal(0);
  readonly enAttente = signal(false);
  readonly fileRetenueParLaLimite = signal(false);
  protected readonly fileLimitee = computed(() => this.enLigne() && this.fileRetenueParLaLimite());
  readonly fileRefusee = computed(() => this.envois.fileRefusee());
  readonly terminee = signal(false);
  readonly evince = signal(false);
  readonly posteLibere = signal(false);
  readonly peutAvancer = signal(false);
  readonly peutReculer = signal(false);
  protected readonly bilanPossible = signal(false);
  private readonly bilanDemande = signal(false);
  protected readonly bilanOuvert = computed(
    () => this.terminee() || (this.bilanDemande() && this.bilanPossible()),
  );
  readonly statutSeance = signal<StatutSession | null>(null);
  readonly refusReponse = signal<RefusDeReponse | null>(null);
  readonly refusDuFlux = signal<RefusDuFlux | null>(null);
  readonly echecEcran = signal<RefusAffiche | null>(null);
  readonly chargementEcran = signal(false);
  readonly retours = signal<ReadonlyMap<string, readonly RetourBrique[]>>(new Map());
  protected readonly pleinEcran = pleinEcranDeLaPage();
  private readonly perte = signal<RefusDeReponse | null>(null);
  private dernierRefus: MotifRefusReponse | null = null;
  private envoisAboutis = 0;
  protected readonly refusAffiche = computed<RefusDeReponse | null>(
    () => this.perte() ?? this.refusReponse(),
  );

  readonly reflexionEnAttente = computed<EtatEnvoiLibre | null>(() => {
    const sessionId = this.sessionId();
    if (sessionId === null || this.terminee()) {
      return null;
    }
    const ecran = this.ecranPresente();
    const ditesParLaBrique =
      ecran !== null && presentationDe(ecran)?.renderer === 'reflection'
        ? cleDeReponseLibre(sessionId, ecran.id, '')
        : null;
    for (const [cle, etat] of this.envois.etatsDesEnvois()) {
      if (
        cle.startsWith(`${sessionId}:`) &&
        (ditesParLaBrique === null || !cle.startsWith(ditesParLaBrique)) &&
        ETATS_EN_FILE.includes(etat)
      ) {
        return etat;
      }
    }
    return null;
  });

  readonly accesPerdu = computed<boolean>(() => this.refusDuFlux()?.motif === 'session');

  private readonly ecranServi = computed(() => ecranAuRang(this.sujet(), this.indexEcran()));

  readonly ecranCourant = computed<EcranContent | null>(() => {
    const ecran = this.ecranServi();
    return estEcranVerrouille(ecran) ? null : (ecran ?? null);
  });

  readonly vueDeSeance = computed<VueDeSeance>(() => {
    if (this.evince()) return 'evince';
    if (this.posteLibere()) return 'libere';
    if (this.terminee()) return 'bilan';
    if (this.echecEcran() !== null) return 'echec-ecran';
    if (this.refusDuFlux() !== null) return 'refus';
    if (this.statutSeance() !== 'en_cours') return 'attente';
    if (this.bilanOuvert()) return 'bilan';
    if (this.chargementEcran()) return 'chargement';
    return estEcranVerrouille(this.ecranServi()) ? 'ecran-ferme' : 'ecran';
  });

  protected readonly navigationOuverte = computed(
    () =>
      !this.terminee() &&
      ['ecran', 'ecran-ferme', 'echec-ecran', 'bilan'].includes(this.vueDeSeance()),
  );

  protected readonly messageEcranFerme = computed(() =>
    texte(this.ecranServi()?.ecranSource === undefined ? 'ecran-ferme' : 'ecran-source-ferme'),
  );

  readonly ecranPresente = computed<EcranContent | null>(() =>
    this.vueDeSeance() === 'ecran' ? this.ecranCourant() : null,
  );

  readonly ecranRenvoye = computed<EcranContent | null>(() => {
    const renvoi = this.ecranCourant()?.renvoi;
    const cible = ecranDIdentifiant(this.sujet()?.ecrans ?? [], renvoi);
    return cible === undefined || estEcranVerrouille(cible) ? null : cible;
  });

  protected readonly leconOuverte = signal<string | null>(null);
  private readonly ecransServis = computed(() =>
    (this.sujet()?.ecrans ?? []).filter((ecran) => !estEcranVerrouille(ecran)),
  );

  protected readonly leconAffichee = computed<EcranContent | null>(() => {
    const titre = this.leconOuverte();
    return titre === null
      ? null
      : (this.ecransServis().find((ecran) => ecran.titre === titre) ?? null);
  });

  protected readonly retoursAffiches = computed(() =>
    avecLesLeconsServies(
      this.retours(),
      new Set(this.ecransServis().flatMap(({ titre }) => titre ?? [])),
      this.indexEcran() >= 0 && this.enAttente()
        ? this.envois.secondsEssaisEnFile(this.sessionId())
        : undefined,
    ),
  );

  readonly direct = computed(() => directDeLEcranCourant(this.ecranCourant(), this.pilotage()));

  protected readonly brouillons = signal<Brouillons | null>(null);

  private readonly pilotage = signal<Readonly<Record<string, PilotageEcran>>>({});

  protected readonly repere = computed(() => {
    const partie = this.ecranCourant()?.partie;
    const minutes = minutesRestantes(this.sujet()?.ecrans ?? [], this.indexEcran());
    const temps =
      minutes === 0
        ? $localize`:@@coursTempsRestantCourt:moins de 5 min`
        : $localize`:@@coursTempsRestant:environ ${minutes}:minutes: min`;
    return partie === undefined
      ? temps
      : $localize`:@@coursPartie:Partie ${partie.rang}:rang: sur ${partie.total}:total:` +
          ` · ${temps}`;
  });

  private readonly ecranVisuel = computed(() => {
    const ecran = this.ecranCourant();
    return ecran !== null && aUnePresentation(ecran);
  });

  private readonly ecransDesIdentifiants = computed<ReadonlyMap<string, string>>(() => {
    const sujet = this.sujet();
    return sujet === null ? new Map() : ecransDesIdentifiants(sujet);
  });

  private readonly port = inject(FORMATIONS_PORT);
  private readonly creerFlux = inject(CREATEUR_FLUX);
  private readonly envois = inject(EnvoisDeSeanceService);
  private readonly router = inject(Router);
  private readonly coursVise = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((parametres) => parametres.get('cours'))),
    { initialValue: null },
  );
  protected readonly retourFormateur = computed(() => {
    const slug = this.coursVise();
    return slug !== null && COURS_EN_SEANCE.includes(slug)
      ? versLaConnexion(this.router, cheminDuPupitre(slug))
      : null;
  });
  private readonly baseUrl = getApiFormationsUrl();
  private readonly enLigne = signal(typeof navigator === 'undefined' || navigator.onLine);
  private readonly incidents: IncidentEtudiant[] = [];
  private readonly debutFormulaire = instantMonotone();
  private readonly defisReveles = new Set<string>();
  private readonly relectures = new Set<string>();
  private readonly verdictsRetenus = new Map<string, VerdictRetenu>();

  private readonly seanceOuverte = signal<Pick<Rattachement, 'sessionId' | 'jeton'> | null>(null);
  protected readonly sessionId = computed(() => this.seanceOuverte()?.sessionId ?? null);
  protected readonly jeton = computed(() => this.seanceOuverte()?.jeton ?? '');
  protected readonly telechargement = computed((): TelechargementDePieceJointe | null => {
    const sessionId = this.sessionId();
    const jeton = this.jeton();
    return sessionId === null
      ? null
      : (ecranId) => this.port.telechargerPieceJointe(sessionId, jeton, ecranId);
  });

  private identite: Identity | null = null;
  private rattachement: Rattachement | null = null;
  private flux: Sync | null = null;
  private verrou: Lock | null = null;
  private deck: Deck | null = null;
  private rythmeDistant: PacingMode = 'pilote';
  private rappelsDemandes = false;
  private etatARelire = false;
  private relectureEnCours = false;
  private lectureDuSujet: Promise<CoursContent> | null = null;
  private readonly estDetruit = suivreLaDestruction(() => {
    this.flux?.close();
    this.verrou?.disarm();
    this.annulerLaRepriseApresLaLimite();
  });
  private repriseApresLaLimite: ReturnType<typeof setTimeout> | null = null;
  private ecranARelire: number | null = null;
  private retenuesDuVidage: boolean[] | null = null;
  private chantier: Promise<void> = Promise.resolve();
  private attenteDuChantier: {
    readonly chantier: Promise<void>;
    readonly fin: Promise<void>;
  } | null = null;

  constructor() {
    const fenetre = typeof window === 'undefined' ? null : window;
    if (fenetre !== null) {
      const surRetour = (): void => {
        this.enLigne.set(true);
        this.chantier = this.reprendreCeQuiAttend();
      };
      const surPerte = (): void => {
        this.enLigne.set(false);
      };
      fenetre.addEventListener('online', surRetour);
      fenetre.addEventListener('offline', surPerte);
      inject(DestroyRef).onDestroy(() => {
        fenetre.removeEventListener('online', surRetour);
        fenetre.removeEventListener('offline', surPerte);
      });
    }
    this.envois.envoisReussis.pipe(takeUntilDestroyed()).subscribe(() => {
      this.envoisAboutis += 1;
      this.reprendreEnFondCeQuiAttend();
    });
    this.envois.limitesAtteintes.pipe(takeUntilDestroyed()).subscribe((limite) => {
      this.repartirApresLaLimite(limite);
    });
    this.envois.reflexionsRefusees.pipe(takeUntilDestroyed()).subscribe((refusee) => {
      this.direLaReflexionPerdue(refusee);
    });
  }

  private reprendreEnFondCeQuiAttend(): void {
    this.chantier = Promise.all([this.chantier, this.reprendreCeQuiAttend()]).then(() => undefined);
  }

  private repartirApresLaLimite(limite: LimiteDeDebit | null): void {
    if (limite === null || this.estDetruit()) {
      return;
    }
    this.annulerLaRepriseApresLaLimite();
    this.repriseApresLaLimite = setTimeout(
      () => {
        this.repriseApresLaLimite = null;
        this.reprendreEnFondCeQuiAttend();
      },
      (limite.minutes ?? 1) * UNE_MINUTE_MS,
    );
  }

  private annulerLaRepriseApresLaLimite(): void {
    if (this.repriseApresLaLimite !== null) {
      clearTimeout(this.repriseApresLaLimite);
      this.repriseApresLaLimite = null;
    }
  }

  private retenirLaRelecture(erreur: unknown): void {
    this.echecEcran.set(echecDeLaRelecture(erreur));
    this.repartirApresLaLimite(limiteDuRefus(erreur));
  }

  quandStabilise(): Promise<void> {
    const chantier = this.chantier;
    if (this.attenteDuChantier?.chantier !== chantier) {
      this.attenteDuChantier = {
        chantier,
        fin: chantier.then(() => (chantier === this.chantier ? undefined : this.quandStabilise())),
      };
    }
    return this.attenteDuChantier.fin;
  }

  protected soumettre(evenement: Event): void {
    evenement.preventDefault();
    const formulaire = evenement.currentTarget as HTMLFormElement;
    this.chantier = this.rattacher(new FormData(formulaire));
  }

  protected surEvenement(evenement: EvenementBrique): void {
    this.chantier = this.traiterEvenement(evenement);
  }

  protected avancer(): void {
    if (this.bilanPossible()) {
      this.bilanDemande.set(true);
      return;
    }
    this.deck?.next();
  }

  protected reculer(): void {
    if (this.bilanOuvert()) {
      this.bilanDemande.set(false);
      return;
    }
    this.deck?.previous();
  }

  protected reessayer(): void {
    if (this.identite !== null && this.rattachement !== null) {
      this.chantier = this.chargerLaSeance(this.identite, this.rattachement);
    }
  }

  private async rattacher(donnees: FormData): Promise<void> {
    const code = normaliserCode(String(donnees.get('code') ?? ''));
    if (code === null) {
      this.echouer('code-invalide', MESSAGE_CODE);
      return;
    }
    const identite = this.enregistrerIdentite(donnees);
    if (identite === null) {
      this.echouer('identite-refusee', MESSAGE_IDENTITE);
      return;
    }
    const rattachement = await this.demanderRattachement(code, identite, donnees);
    if (rattachement === null || this.estDetruit()) {
      return;
    }
    this.identite = identite;
    this.rattachement = rattachement;
    await this.chargerLaSeance(identite, rattachement);
  }

  private async chargerLaSeance(identite: Identity, rattachement: Rattachement): Promise<void> {
    const sujet = await this.lireLeSujet(rattachement);
    if (sujet !== null && !this.estDetruit()) {
      this.ouvrirLaSeance(identite, rattachement, sujet);
      await Promise.all([
        this.relireMonEtat(),
        this.chargerLesDonneesDeLEcran(this.ecranCourant() ?? undefined),
      ]);
    }
  }

  private attenteAvantLeRattachement(): number {
    return bornerEntre(
      DELAI_MINIMUM_FORMULAIRE_MS - dureeMonotoneDepuis(this.debutFormulaire),
      0,
      DELAI_MINIMUM_FORMULAIRE_MS,
    );
  }

  private async demanderRattachement(
    code: string,
    identite: Identity,
    donnees: FormData,
  ): Promise<Rattachement | null> {
    this.motifEchec.set(null);
    this.messageEchec.set(null);
    this.etat.set('rattachement');
    for (
      let restant = this.attenteAvantLeRattachement();
      restant > 0;
      restant = this.attenteAvantLeRattachement()
    ) {
      await new Promise<void>((resolve) => setTimeout(resolve, restant));
    }
    if (this.estDetruit()) {
      return null;
    }
    try {
      const rattachement = await firstValueFrom(
        this.port.rejoindre(code, {
          prenom: identite.prenom,
          nom: identite.nom,
          email: identite.email,
          website: String(donnees.get('website') ?? ''),
          formFillDurationMs: dureeMonotoneDepuis(this.debutFormulaire),
          secretDeReprise: lireSecretDeReprise(code),
        }),
      );
      memoriserSecretDeReprise(code, rattachement.secretDeReprise);
      return rattachement;
    } catch (erreur) {
      this.etat.set('code');
      const refus = erreur instanceof RattachementRefuse ? erreur : null;
      this.echouer(refus?.motif ?? 'rattachement-impossible', refus?.message ?? MESSAGE_ECHEC);
      return null;
    }
  }

  private async lireLeSujet(rattachement: Rattachement): Promise<CoursContent | null> {
    this.etat.set('chargement');
    try {
      return await firstValueFrom(this.port.lireSujet(rattachement.sessionId, rattachement.jeton));
    } catch (erreur) {
      this.refusSujet.set(lireRefus(erreur));
      this.etat.set('sujet-refuse');
      return null;
    }
  }

  private enregistrerIdentite(donnees: FormData): Identity | null {
    try {
      return saveIdentity({
        prenom: String(donnees.get('prenom') ?? ''),
        nom: String(donnees.get('nom') ?? ''),
        email: String(donnees.get('email') ?? ''),
      }).identite;
    } catch {
      return null;
    }
  }

  private echouer(motif: MotifEchec, message: string): void {
    this.motifEchec.set(motif);
    this.messageEchec.set(message);
  }

  private ouvrirLaSeance(
    identite: Identity,
    rattachement: Rattachement,
    sujet: CoursContent,
  ): void {
    this.seanceOuverte.set({ sessionId: rattachement.sessionId, jeton: rattachement.jeton });
    purgerLesAutresBrouillons(rattachement.sessionId, rattachement.participantId);
    this.envois.ouvrir(rattachement.sessionId);
    this.brouillons.set(creerBrouillons(rattachement.sessionId, rattachement.participantId));
    this.sujet.set(sujet);
    const deck = this.monterLeDeck(sujet, rattachement);
    const flux = this.creerFlux({
      baseUrl: this.baseUrl,
      sessionId: rattachement.sessionId,
      jeton: rattachement.jeton,
    });
    flux.onState((etat) => this.suivreLeFlux(deck, etat));
    flux.onStatut((statut) => {
      this.refusDuFlux.set(refusDuFlux(statut));
      if (this.refusDuFlux()?.statut === STATUT_INTROUVABLE) {
        this.chantier = this.reconnaitreLEffacement();
      }
    });
    flux.onFin((raison) => this.finirSelon(raison));
    flux.ouvrir();
    this.flux = flux;
    this.identite = identite;
    this.configurerLeVerrou(ecranAuRang(sujet, deck.current()));
    this.etat.set('seance');
  }

  private finirSelon(raison: RaisonDeFin | null): void {
    const placePerdue = raison === 'evince' || raison === 'revoque';
    if (
      placePerdue &&
      this.dernierRefus !== null &&
      REFUS_D_UNE_PLACE_PERDUE.includes(this.dernierRefus)
    ) {
      this.perte.set(PLACE_REPRISE);
    }
    if (raison === 'evince') {
      this.evince.set(true);
      return;
    }
    this.posteLibere.set(raison === 'revoque');
    this.clore();
  }

  private async reconnaitreLEffacement(): Promise<void> {
    await this.pourLaSeance(async (sessionId, jeton) => {
      try {
        await firstValueFrom(this.port.lireBilan(sessionId, jeton));
      } catch (erreur) {
        if (erreur instanceof BilanRefuse && erreur.motif === 'effacee' && !this.estDetruit()) {
          this.clore();
        }
      }
    });
  }

  private clore(): void {
    this.terminee.set(true);
    const abandonnee = abandonnerLaFile();
    if (abandonnee && this.retenuesDuVidage === null) {
      this.direLaFileAbandonnee();
    }
    this.enAttente.set(false);
    this.brouillons()?.purger();
    clearIdentity();
  }

  private direLaFileAbandonnee(): void {
    this.perte.set(this.posteLibere() ? PLACE_REPRISE : SEANCE_CLOSE);
  }

  private monterLeDeck(sujet: CoursContent, rattachement: Rattachement): Deck {
    const deck = createDeck(sujet, { role: 'etudiant' });
    deck.subscribe(() => this.suivreLeDeck(deck));
    this.rythmeDistant = rattachement.modeRythme;
    deck.setPacing(rattachement.modeRythme, null);
    deck.applyRemote(rattachement.ecranCourant);
    this.deck = deck;
    return deck;
  }

  private suivreLeDeck(deck: Deck): void {
    const index = deck.current();
    if (index !== this.indexEcran()) {
      this.indexEcran.set(index);
      this.echecEcran.set(null);
      this.leconOuverte.set(null);
      this.bilanDemande.set(false);
      this.configurerLeVerrou(ecranAuRang(this.sujet(), index));
      this.chantier = this.chargerLecranSiNecessaire(index);
    }
    this.peutAvancer.set(deck.canNavigate(index + 1));
    this.peutReculer.set(deck.canNavigate(index - 1));
    this.bilanPossible.set(
      this.rythmeDistant === 'libre' && index + 1 === this.sujet()?.ecrans.length,
    );
  }

  private configurerLeVerrou(ecran: EcranContent | undefined): void {
    if (ecran === undefined) {
      return;
    }
    this.verrou?.disarm();
    const verrou = createLock(regimeDeLEcran(ecran));
    verrou.onIncident((incident) => {
      this.incidents.push({ type: incident.type, horodatage: incident.horodatage });
    });
    verrou.arm();
    this.verrou = verrou;
  }

  private async chargerLecranSiNecessaire(index: number): Promise<void> {
    const sessionId = this.sessionId();
    const jeton = this.jeton();
    if (sessionId === null || jeton === '') {
      return;
    }
    this.ecranARelire = null;
    const ecran = ecranAuRang(this.sujet(), index);
    if (!estEcranVerrouille(ecran)) {
      await this.chargerLesDonneesDeLEcran(ecran);
      return;
    }
    this.chargementEcran.set(true);
    this.echecEcran.set(null);
    try {
      const sujet = await this.relireLeSujet(sessionId, jeton);
      if (!this.estDetruit()) {
        this.sujet.set(sujet);
        const relu = ecranAuRang(sujet, index);
        this.configurerLeVerrou(relu);
        if (!estEcranVerrouille(relu)) {
          await this.chargerLesDonneesDeLEcran(relu);
        }
      }
    } catch (erreur) {
      this.ecranARelire = index;
      this.retenirLaRelecture(erreur);
    } finally {
      if (!this.estDetruit()) {
        this.chargementEcran.set(false);
      }
    }
  }

  private async relireLEcranRetenu(): Promise<void> {
    const index = this.ecranARelire;
    if (index !== null && index === this.indexEcran()) {
      await this.chargerLecranSiNecessaire(index);
    }
  }

  private relireLeSujet(sessionId: string, jeton: string): Promise<CoursContent> {
    this.lectureDuSujet ??= firstValueFrom(this.port.lireSujet(sessionId, jeton)).finally(() => {
      this.lectureDuSujet = null;
    });
    return this.lectureDuSujet;
  }

  private async chargerLesDonneesDeLEcran(ecran: EcranContent | undefined): Promise<void> {
    if (ecran?.type === BRIQUE_DE_RAPPEL && !this.rappelsDemandes) {
      await this.chargerLesRappels(ecran.id);
    }
  }

  private chargerLesRappels(screenId: string): Promise<void> {
    return this.pourLaSeance(async (sessionId, jeton) => {
      this.rappelsDemandes = true;
      try {
        const { questions } = await firstValueFrom(this.port.lireRappels(sessionId, jeton));
        this.ajouter(screenId, [{ kind: 'rappels', questions }]);
      } catch (erreur) {
        this.rappelsDemandes = false;
        const refus = refusDe(erreur);
        const message = limiteDuRefus(refus) === null ? texte('spaced-erreur') : refus.message;
        this.ajouter(screenId, [retourDeRefus(refus.motif, message)]);
      }
    });
  }

  private suivreLeFlux(deck: Deck, etat: EtatSession): void {
    this.statutSeance.set(etat.etat);
    if (etat.etat === 'terminee') {
      this.clore();
    }
    if (etat.etat === 'en_cours' && this.refusReponse()?.motif === 'seance-non-demarree') {
      this.refusReponse.set(null);
    }
    if (etat.etat === 'en_cours' && this.perte()?.motif === 'seance-non-demarree') {
      this.perte.set(null);
    }
    this.pilotage.set(etat.pilotage);
    const bascule = etat.modeRythme !== this.rythmeDistant;
    this.rythmeDistant = etat.modeRythme;
    deck.setPacing(etat.modeRythme, etat.intervalleLibre);
    if (doitSuivreLeFormateur(deck.current(), etat, bascule)) {
      deck.applyRemote(etat.ecranCourant);
    }
    this.chantier = Promise.all([
      this.reprendreCeQuiAttend(),
      this.relireLesStrategiesRevelees(),
      this.relireLesVerdictsRetenus(),
    ]).then(() => undefined);
  }

  private reprendreCeQuiAttend(): Promise<void> {
    return Promise.all([
      this.viderLaFile(),
      this.relireLEcranRetenu(),
      this.relireLesRevelations(),
      this.etatARelire ? this.relireMonEtat() : undefined,
    ]).then(() => undefined);
  }

  private relecturesEnRetard(sujet: CoursContent): readonly string[] {
    const pilotage = this.pilotage();
    const reveles = Object.values(pilotage).filter(({ revele }) => revele === true).length;
    return sujet.ecrans.flatMap((ecran, index) => {
      const courant = pilotage[ecran.id];
      const servi = ecran.donnees?.['etayage'];
      if (
        ecran.type === 'fp-worked' &&
        typeof servi === 'number' &&
        (courant?.etayage ?? 0) > servi
      ) {
        return [`etapes:${ecran.id}:${courant?.etayage ?? 0}`];
      }
      if (
        estEcranVerrouille(ecran) &&
        ecran.ecranSource !== undefined &&
        pilotage[ecran.ecranSource]?.revele === true
      ) {
        return [`verrou:${ecran.id}`];
      }
      if (
        estEcranVerrouille(ecran) &&
        ecran.ecranSource === undefined &&
        index === this.indexEcran() &&
        reveles > 0
      ) {
        return [`ferme:${ecran.id}:${reveles}`];
      }
      if (ecran.revelation === undefined && sourceRevelee(ecran, courant)) {
        return [`source:${ecran.id}`];
      }
      if (explicationsEnRetard(ecran, courant)) {
        return [`explications:${ecran.id}:${courant?.explicationsDevoilees ?? 0}`];
      }
      return [];
    });
  }

  private async relireLesRevelations(): Promise<void> {
    const sessionId = this.sessionId();
    const sujet = this.sujet();
    if (sessionId === null || sujet === null || this.relectureEnCours) {
      return;
    }
    const nouvelles = this.relecturesEnRetard(sujet).filter((cle) => !this.relectures.has(cle));
    if (nouvelles.length === 0) {
      return;
    }
    for (const cle of nouvelles) {
      this.relectures.add(cle);
    }
    this.relectureEnCours = true;
    try {
      const relu = await this.relireLeSujet(sessionId, this.jeton());
      if (!this.estDetruit()) {
        this.sujet.set(relu);
        this.suivreLeSujetRelu(relu);
      }
    } catch (erreur) {
      for (const cle of nouvelles) {
        this.relectures.delete(cle);
      }
      this.retenirLaRelecture(erreur);
    } finally {
      this.relectureEnCours = false;
    }
  }

  private suivreLeSujetRelu(relu: CoursContent): void {
    if (!estEcranVerrouille(ecranAuRang(relu, this.indexEcran()))) {
      this.echecEcran.set(null);
    }
  }

  private async pourLaSeance(
    action: (sessionId: string, jeton: string) => Promise<unknown>,
  ): Promise<void> {
    const sessionId = this.sessionId();
    if (sessionId === null) {
      return;
    }
    await action(sessionId, this.jeton());
  }

  private async relireLesStrategiesRevelees(): Promise<void> {
    const ecran = this.ecranCourant();
    const sessionId = this.sessionId();
    const defiId = identifiantPorte(ecran?.donnees, 'probleme');
    if (
      ecran === null ||
      sessionId === null ||
      ecran.type !== BRIQUE_DE_DEFI ||
      defiId === null ||
      this.pilotage()[ecran.id]?.revele !== true ||
      this.defisReveles.has(defiId) ||
      !(this.retours().get(ecran.id) ?? []).some((retour) => retour.kind === 'strategies')
    ) {
      return;
    }
    this.defisReveles.add(defiId);
    await this.lireLesStrategies(sessionId, ecran.id, defiId);
  }

  private async lireLesStrategies(
    sessionId: string,
    screenId: string,
    defiId: string,
  ): Promise<void> {
    try {
      const { strategies } = await firstValueFrom(
        this.port.lireStrategies(sessionId, this.jeton(), defiId),
      );
      this.ajouter(screenId, [{ kind: 'strategies', defiId, strategies }]);
    } catch {
      this.defisReveles.delete(defiId);
    }
  }

  private ajouter(screenId: string, retours: readonly RetourBrique[]): void {
    this.retours.update((existants) => ajouterRetours(existants, screenId, retours));
  }

  private ajouterParEcran(parEcran: Iterable<readonly [string, readonly RetourBrique[]]>): void {
    for (const [screenId, retours] of parEcran) {
      this.ajouter(screenId, retours);
    }
  }

  private ecranDe(identifiant: string): string | null {
    return this.ecransDesIdentifiants().get(identifiant) ?? null;
  }

  private async relireMonEtat(): Promise<void> {
    const sessionId = this.sessionId();
    const sujet = this.sujet();
    if (sessionId === null || sujet === null) {
      return;
    }
    try {
      const vu = this.pilotage();
      const aboutis = this.envoisAboutis;
      const etat = await firstValueFrom(this.port.lireMonEtat(sessionId, this.jeton()));
      if (aboutis !== this.envoisAboutis) {
        await this.relireMonEtat();
        return;
      }
      this.etatARelire = false;
      this.envois.restaurer(sessionId, etat.reponsesLibres);
      const rappels = new Set(etat.rappels.questionIds);
      const ecranDesRappels = ecranDuRappel(sujet);
      const retrouves = retoursDeLEtat(etat, (identifiant) =>
        rappels.has(identifiant) ? ecranDesRappels : this.ecranDe(identifiant),
      );
      this.ajouterParEcran(retrouves);
      for (const questionId of questionsAuVerdictRetenu(etat)) {
        this.retenirLeVerdict(questionId, vu);
      }
      await Promise.all(
        etat.defis.map((defi) => {
          const screenId = this.ecranDe(defi.defiId);
          return screenId === null
            ? Promise.resolve()
            : this.lireLesStrategies(sessionId, screenId, defi.defiId);
        }),
      );
    } catch (erreur) {
      this.etatARelire = true;
      this.repartirApresLaLimite(limiteDuRefus(erreur));
    }
  }

  private async traiterEvenement(evenement: EvenementBrique): Promise<void> {
    if (this.sessionId() === null) {
      return;
    }
    this.retours.update((existants) => retirerLesRefus(existants, evenement.screenId));
    if (evenement.kind !== 'lecon') {
      this.perte.set(null);
      this.dernierRefus = null;
    }
    this.remonterLesIncidents();
    switch (evenement.kind) {
      case 'reponse':
        return this.envoyerOuMettreEnFile(
          { nature: evenement.secondEssai === true ? 'second-essai' : 'reponse', ...evenement },
          evenement.screenId,
        );
      case 'lecon':
        this.leconOuverte.set(evenement.titre);
        return;
      case 'production':
        return this.envoyerOuMettreEnFile(
          { nature: 'production', ...evenement },
          evenement.screenId,
        );
      case 'jalon':
        return this.envoyerOuMettreEnFile(
          { nature: 'jalon', questionId: evenement.sondageId, valeur: evenement.etat, dureeMs: 0 },
          evenement.screenId,
        );
      case 'tentative':
        return this.tenter(evenement);
      case 'libre':
        return this.envoyerLeTexte(evenement);
      case 'defi':
        return this.defier(evenement);
      case 'evaluation-machine':
      case 'evaluation-feuille':
      case 'evaluation-tableau':
        return this.evaluer(evenement);
    }
  }

  private envoyerOuMettreEnFile(envoi: Envoi, screenId: string): Promise<void> {
    return this.pourLaSeance(async (sessionId) => {
      const issue: IssueDeLEnvoi = this.enLigne()
        ? await this.transmettre(sessionId, envoi, screenId, false)
        : { limitee: false };
      if (issue === 'transmise') {
        await this.reprendreCeQuiAttend();
        return;
      }
      const limiteeEnFile = this.enAttente() && this.fileRetenueParLaLimite();
      this.mettreEnFile(envoi);
      this.retenuesDuVidage?.push(issue.limitee);
      this.fileRetenueParLaLimite.set(limiteeEnFile || issue.limitee);
    });
  }

  private async transmettre(
    sessionId: string,
    envoi: Envoi,
    screenId: string | null,
    depuisLaFile: boolean,
  ): Promise<IssueDeLEnvoi> {
    try {
      const retour = await this.envoyer(sessionId, envoi);
      this.envoisAboutis += 1;
      this.refusReponse.set(null);
      if (screenId !== null && retour !== null) {
        this.ajouter(screenId, [retour]);
      }
      return 'transmise';
    } catch (erreur) {
      const refus = refusDe(erreur);
      if (refus.motif === 'reseau') {
        const limite = limiteDuRefus(refus);
        this.repartirApresLaLimite(limite);
        return { limitee: limite !== null };
      }
      await this.traiterLeRefus(refus, envoi.questionId, screenId, depuisLaFile);
      return 'transmise';
    }
  }

  private async envoyer(sessionId: string, envoi: Envoi): Promise<RetourBrique | null> {
    const jeton = this.jeton();
    const vu = this.pilotage();
    if (envoi.nature === 'production') {
      const verdict = await firstValueFrom(
        this.port.envoyerProduction(sessionId, jeton, {
          questionId: envoi.questionId,
          valeur: envoi.valeur as ValeurProduction,
          dureeMs: envoi.dureeMs,
        }),
      );
      const retour = retourDeProduction(
        envoi.questionId,
        verdict,
        envoi.valeur as ValeurProduction,
      );
      if (retour === null) {
        this.retenirLeVerdict(envoi.questionId, vu);
      }
      return retour;
    }
    if (envoi.nature === 'jalon') {
      await firstValueFrom(
        this.port.declarerJalon(sessionId, jeton, envoi.questionId, envoi.valeur as EtatPulse),
      );
      return null;
    }
    const reponse: ReponseEtudiant = {
      questionId: envoi.questionId,
      valeur: envoi.valeur as ValeurReponse,
      dureeMs: envoi.dureeMs,
    };
    const repris = envoi.nature === 'second-essai';
    const verdict = await firstValueFrom(
      repris
        ? this.port.reprendre(sessionId, jeton, reponse)
        : this.port.repondre(sessionId, jeton, reponse),
    );
    if (verdict.reussite === null) {
      this.retenirLeVerdict(envoi.questionId, vu);
    }
    return repris
      ? retourDuSecondEssai(envoi.questionId, verdict)
      : retourDeReponse(envoi.questionId, verdict);
  }

  private async traiterLeRefus(
    refus: ReponseRefusee,
    questionId: string,
    screenId: string | null,
    depuisLaFile: boolean,
  ): Promise<void> {
    if (refus.motif === 'deja-repondue') {
      await this.relireMonEtat();
      if (screenId !== null) {
        this.ajouter(screenId, [{ kind: 'deja-repondu', questionId }]);
      }
      return;
    }
    if (screenId !== null) {
      this.ajouter(screenId, [retourDeRefus(refus.motif, refus.message)]);
    }
    this.retenirLaPerte(refus, depuisLaFile);
    if (screenId === null || this.ecranVisuel()) {
      this.refusReponse.set({ motif: refus.motif, message: refus.message });
    }
  }

  private tenter(evenement: EvenementDe<'tentative'>): Promise<void> {
    return this.pourLaSeance(async (sessionId, jeton) => {
      try {
        const verdict = await firstValueFrom(
          this.port.tenterEnigme(sessionId, jeton, evenement.parcoursId, {
            enigmeId: evenement.enigmeId,
            reponse: evenement.reponse,
            dureeMs: evenement.dureeMs,
          }),
        );
        this.envoisAboutis += 1;
        this.ajouter(evenement.screenId, [
          retourDeTentative(evenement.parcoursId, evenement.enigmeId, verdict),
        ]);
      } catch (erreur) {
        const refus = this.signalerLeRefus(evenement.screenId, erreur, 'tentatives-reseau');
        if (MOTIFS_DE_RESYNCHRONISATION.includes(refus.motif) || refus.motif === 'deja-repondue') {
          await this.relireMonEtat();
        }
        return;
      }
      await this.reprendreCeQuiAttend();
    });
  }

  private signalerLeRefus(
    screenId: string,
    erreur: unknown,
    coupure: 'tentatives-reseau' | 'evaluation-reseau' | 'feuille-reseau',
  ): ReponseRefusee {
    const refus = refusDe(erreur);
    const message =
      refus.motif === 'reseau' && limiteDuRefus(refus) === null ? texte(coupure) : refus.message;
    this.ajouter(screenId, [retourDeRefus(refus.motif, message)]);
    if (coupure === 'tentatives-reseau') {
      this.retenirLaPerte(refus);
    }
    return refus;
  }

  private retenirLaPerte({ motif, message }: ReponseRefusee, depuisLaFile = false): void {
    this.dernierRefus = motif;
    if (depuisLaFile || motif === 'seance-terminee') {
      this.perte.set({ motif, message });
    }
  }

  private direLaReflexionPerdue({ screenId, etat }: ReflexionRefusee): void {
    if (etat === 'seance_terminee') {
      this.perte.set(SEANCE_CLOSE);
      return;
    }
    this.dernierRefus = etat === 'echec' ? 'refusee' : null;
    if (this.ecranPresente()?.id !== screenId) {
      this.perte.set(REFLEXION_PERDUE);
    }
  }

  private evaluer(evenement: DemandeDEvaluation): Promise<void> {
    return this.pourLaSeance(async (sessionId, jeton) => {
      try {
        const retour = await this.evaluation(sessionId, jeton, evenement);
        this.retours.update((existants) => remplacerRetour(existants, evenement.screenId, retour));
      } catch (erreur) {
        const coupure =
          evenement.kind === 'evaluation-machine' ? 'evaluation-reseau' : 'feuille-reseau';
        this.signalerLeRefus(evenement.screenId, erreur, coupure);
        return;
      }
      await this.reprendreCeQuiAttend();
    });
  }

  private async evaluation(
    sessionId: string,
    jeton: string,
    evenement: DemandeDEvaluation,
  ): Promise<RetourBrique> {
    if (evenement.kind === 'evaluation-machine') {
      const sorties = await firstValueFrom(
        this.port.evaluerMachine(sessionId, jeton, evenement.screenId, evenement.reglages),
      );
      return { kind: 'machine-evaluee', sorties };
    }
    if (evenement.kind === 'evaluation-tableau') {
      const { planId, rang, saisies } = evenement;
      const evalue = await firstValueFrom(
        this.port.evaluerTableau(sessionId, jeton, planId, saisies),
      );
      return { kind: 'tableau-evalue', planId, rang, evalue };
    }
    const { planId, rang, demande } = evenement;
    const evaluee = await firstValueFrom(
      this.port.evaluerFeuille(sessionId, jeton, planId, demande),
    );
    return { kind: 'feuille-evaluee', planId, rang, evaluee };
  }

  private defier(evenement: EvenementDe<'defi'>): Promise<void> {
    return this.pourLaSeance(async (sessionId, jeton) => {
      try {
        const { strategies } = await firstValueFrom(
          this.port.envoyerDefi(sessionId, jeton, evenement.defiId, {
            texte: evenement.texte,
            dureeMs: evenement.dureeMs,
          }),
        );
        this.envoisAboutis += 1;
        this.envois.restaurer(sessionId, [
          { activityId: evenement.defiId, response: evenement.texte },
        ]);
        this.ajouter(evenement.screenId, [
          { kind: 'strategies', defiId: evenement.defiId, strategies },
        ]);
      } catch (erreur) {
        this.signalerLeRefus(evenement.screenId, erreur, 'tentatives-reseau');
        return;
      }
      await this.reprendreCeQuiAttend();
    });
  }

  private envoyerLeTexte(evenement: EvenementDe<'libre'>): Promise<void> {
    return this.pourLaSeance((sessionId, jeton) =>
      this.envois.envoyer(sessionId, jeton, {
        screenId: evenement.screenId,
        activityId: evenement.activityId,
        response: evenement.response,
        dureeMs: evenement.dureeMs,
      }),
    );
  }

  private retenirLeVerdict(questionId: string, vu: Readonly<Record<string, PilotageEcran>>): void {
    const screenId = this.ecranDe(questionId);
    if (screenId === null) {
      return;
    }
    this.verdictsRetenus.set(questionId, { screenId, pilotage: vu[screenId] });
    if (!memeValeur(this.pilotage()[screenId], vu[screenId])) {
      this.chantier = this.chantier.then(() => this.relireLesVerdictsRetenus());
    }
  }

  private async relireLesVerdictsRetenus(): Promise<void> {
    const pilotage = this.pilotage();
    const pilotes = [...this.verdictsRetenus].filter(
      ([, retenu]) => !memeValeur(pilotage[retenu.screenId], retenu.pilotage),
    );
    if (pilotes.length === 0) {
      return;
    }
    for (const [questionId, retenu] of pilotes) {
      this.verdictsRetenus.set(questionId, { ...retenu, pilotage: pilotage[retenu.screenId] });
    }
    await this.pourLaSeance(async (sessionId, jeton) => {
      try {
        const etat = await firstValueFrom(this.port.lireMonEtat(sessionId, jeton));
        this.poserLesVerdictsServis(etat);
      } catch {
        for (const [questionId, retenu] of pilotes) {
          this.verdictsRetenus.set(questionId, retenu);
        }
      }
    });
  }

  private poserLesVerdictsServis(etat: EtatParticipant): void {
    const { servies, retours } = verdictsServis(
      etat,
      new Set(this.verdictsRetenus.keys()),
      (identifiant) => this.ecranDe(identifiant),
    );
    for (const questionId of servies) {
      this.verdictsRetenus.delete(questionId);
    }
    this.ajouterParEcran(retours);
  }

  private mettreEnFile(envoi: Envoi): void {
    const sessionId = this.sessionId();
    if (sessionId !== null && this.envois.mettreEnFile({ ...envoi, sessionId })) {
      this.enAttente.set(true);
    }
  }

  private async viderLaFile(): Promise<void> {
    const sessionId = this.sessionId();
    if (sessionId === null || this.retenuesDuVidage !== null) {
      return;
    }
    const retenues: boolean[] = [];
    this.retenuesDuVidage = retenues;
    try {
      const libres = await this.envois.reprendre(sessionId, this.jeton(), async (envoi) => {
        const issue = await this.renvoyer(envoi);
        if (issue !== 'transmise') {
          retenues.push(issue.limitee);
        }
        return issue === 'transmise';
      });
      const encoreEnFile = [...libres.values()].some((etat) => ETATS_EN_FILE.includes(etat));
      if (this.terminee() && (retenues.length > 0 || encoreEnFile)) {
        this.direLaFileAbandonnee();
      }
    } finally {
      this.retenuesDuVidage = null;
      this.enAttente.set(this.envois.reponsesEnAttente(sessionId));
      this.fileRetenueParLaLimite.set(this.enAttente() && retenues.includes(true));
    }
  }

  private async renvoyer(envoi: EnvoiReponse): Promise<IssueDeLEnvoi> {
    const sessionId = this.sessionId();
    if (sessionId === null || envoi.sessionId !== sessionId) {
      return { limitee: false };
    }
    return this.transmettre(sessionId, envoi, this.ecranDe(envoi.questionId), true);
  }

  private remonterLesIncidents(): void {
    const sessionId = this.sessionId();
    if (sessionId === null || this.incidents.length === 0) {
      return;
    }
    const lot = [...this.incidents];
    this.incidents.length = 0;
    void firstValueFrom(this.port.signalerIncidents(sessionId, this.jeton(), lot)).catch(
      () => undefined,
    );
  }
}
