import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { type Observable, tap } from 'rxjs';
import type { LigneDuBilanResponseDto } from '../../../../../../contrat/types.gen';
import { LIBELLES_DES_INCIDENTS } from '../../../../core/models/libelles-des-incidents';
import type { ParticipantRapporte, RapportSeance } from '../../../../core/ports/formations.port';
import { heureCourteDuSite, heureDuSite } from '../../../../shared/pipes/date-du-site.pipe';
import { FORMATIONS_PORT } from '../../../../core/ports/formations.port';
import { type Chargement, lectureSuivie } from '../../lecture-suivie';
import type { DerouleCours } from '../../../../../cours/content/types';
import { enoncesDesActivites } from '../../../../shared/slides/session/lecture-ecran';
import { DefileurDeTableauComponent } from '../../../../shared/slides/defileur-de-tableau/defileur-de-tableau.component';
import { telechargerFichier } from '../../../../shared/utils/telechargement.utils';
import { chantierApresRendu } from '../chantier-apres-rendu';
import { formaterPart } from '../../../../../cours/runtime/core/texte/typographie';

interface LigneClassement {
  participant: ParticipantRapporte;
  sansReponse: boolean;
}

interface IncidentLu {
  readonly heure: string;
  readonly libelle: string;
}

interface QuestionManquee extends LigneDuBilanResponseDto {
  readonly confusion: string | null;
  readonly lecon: string | null;
}

const NOMBRE_CONFUSIONS_FREQUENTES = 5;
const NOMBRE_DE_QUESTIONS_MANQUEES = 3;

interface LibellesDeLaSeance {
  readonly ecrans: ReadonlyMap<string, string | null>;
  readonly activites: ReadonlyMap<string, string>;
}

const AUCUN_LIBELLE: LibellesDeLaSeance = { ecrans: new Map(), activites: new Map() };

function libellesDeLaSeance({ ecrans }: DerouleCours): LibellesDeLaSeance {
  return {
    ecrans: new Map(ecrans.map(({ id, titre }) => [id, titre ?? null])),
    activites: new Map(ecrans.flatMap((ecran) => [...enoncesDesActivites(ecran)])),
  };
}

@Component({
  selector: 'app-cours-synthese',
  standalone: true,
  imports: [DefileurDeTableauComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cours-synthese">
      <h2 i18n="synthese.titre|@@syntheseTitre">Synthèse de la séance</h2>
      @if (rapport(); as lu) {
        @switch (lu.syntheseParMail) {
          @case ('envoyee') {
            <p data-testid="synthese-mail" i18n="synthese.mailEnvoye|@@syntheseMailEnvoye">
              Effacée à partir de {{ heureDEffacement() }}. Le détail est dans votre mail.
            </p>
          }
          @case ('en-attente') {
            <p data-testid="synthese-mail" i18n="synthese.mailEnCours|@@syntheseMailEnCours">
              Envoi du mail en cours.
            </p>
          }
          @case ('non-partie') {
            <p data-testid="synthese-mail" i18n="synthese.mailNonParti|@@syntheseMailNonParti">
              Mail non parti&nbsp;: rien ne s’efface.
            </p>
          }
        }
      }
      @if (vide()) {
        <p data-testid="synthese-vide" role="status" i18n="synthese.vide|@@syntheseVide">
          Aucun participant n'a rejoint cette séance.
        </p>
      } @else if (rapport() === null) {
        @if (!effacee() && !echec()) {
          <p
            data-testid="synthese-chargement"
            role="status"
            i18n="@@panneauActiviteParticipantsChargement"
          >
            Chargement…
          </p>
        }
      } @else {
        @if (manquees().length > 0) {
          <section>
            <h3 i18n="synthese.manqueesTitre|@@syntheseManqueesTitre">À reprendre</h3>
            <ol class="synthese-manquees">
              @for (question of manquees(); track question.questionId) {
                <li>
                  <strong class="texte-servi" data-testid="synthese-manquee-enonce">{{
                    question.enonce
                  }}</strong>
                  <span>{{ question.reussite }}. {{ question.erreurs }}.</span>
                  @if (question.confusion !== null) {
                    <span
                      ><ng-container i18n="synthese.erreurFrequente|@@syntheseErreurFrequente"
                        >Erreur fréquente&nbsp;:</ng-container
                      >
                      <span data-testid="synthese-manquee-confusion">{{
                        question.confusion
                      }}</span></span
                    >
                  }
                  @if (question.lecon !== null) {
                    <span
                      ><ng-container i18n="synthese.aRevoir|@@syntheseARevoir"
                        >À revoir&nbsp;:</ng-container
                      >
                      <span data-testid="synthese-manquee-lecon">{{ question.lecon }}</span></span
                    >
                  }
                </li>
              }
            </ol>
          </section>
        } @else if (aRepondu()) {
          <p
            data-testid="synthese-aucune-manquee"
            i18n="synthese.aucuneManquee|@@syntheseAucuneManquee"
          >
            Aucune question manquée
          </p>
        }
        <details class="synthese-detail" data-testid="synthese-detail">
          <summary i18n="synthese.detail|@@syntheseDetail">Tout le détail</summary>
          <app-defileur-de-tableau>
            <table data-testid="synthese-questions">
              <caption i18n="synthese.questionsLegende|@@syntheseQuestionsLegende">
                Les autres questions
              </caption>
              <tbody>
                @for (question of autresQuestions(); track question.questionId) {
                  <tr data-testid="synthese-question-ligne">
                    <th scope="row" class="texte-servi" data-testid="synthese-question-libelle">
                      {{ question.enonce }}
                    </th>
                    <td data-testid="synthese-question-reussite">{{ question.reussite }}</td>
                    <td>{{ question.erreurs }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </app-defileur-de-tableau>
          <app-defileur-de-tableau>
            <table data-testid="synthese-classement">
              <thead>
                <tr>
                  <th i18n="synthese.etudiant|@@syntheseEtudiant">Étudiant</th>
                  <th i18n="synthese.avancement|@@syntheseAvancement">Avancement</th>
                </tr>
              </thead>
              <tbody>
                @for (ligne of classement(); track ligne.participant.email) {
                  <tr data-testid="synthese-ligne">
                    <td data-testid="synthese-nom">
                      {{ ligne.participant.prenom }} {{ ligne.participant.nom }}
                    </td>
                    @if (ligne.sansReponse) {
                      <td
                        data-testid="synthese-sans-reponse"
                        i18n="synthese.sansReponse|@@syntheseSansReponse"
                      >
                        N'a répondu à aucune question
                      </td>
                    } @else {
                      <td data-testid="synthese-avancement">
                        {{ formaterPart(ligne.participant.completion) }}
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </app-defileur-de-tableau>
          @if (confusionsFrequentes().length > 0) {
            <section>
              <h3 i18n="synthese.confusionsTitre|@@syntheseConfusionsTitre">Erreurs fréquentes</h3>
              <ol data-testid="synthese-confusions">
                @for (confusion of confusionsFrequentes(); track confusion.id) {
                  <li data-testid="synthese-confusion">
                    <span data-testid="synthese-confusion-libelle">{{ confusion.libelle }}</span
                    >&ngsp;
                    <span data-testid="synthese-confusion-nombre">{{ confusion.nombre }}</span>
                  </li>
                }
              </ol>
            </section>
          }
          @if (fragiles().length > 0) {
            <section>
              <h3 i18n="synthese.fragiles|@@syntheseFragiles">Notions fragiles</h3>
              <ul data-testid="synthese-fragiles">
                @for (fragile of fragiles(); track fragile.concept) {
                  <li data-testid="synthese-fragile">
                    <span data-testid="synthese-fragile-concept">{{ fragile.libelle }}</span
                    >&ngsp;
                    <span data-testid="synthese-fragile-effectif">{{ fragile.effectif }}</span
                    >&ngsp;
                    @if (fragile.effectif === 1) {
                      <span i18n="synthese.sEstTrompe|@@syntheseSEstTrompe"
                        >étudiant s’y est trompé</span
                      >
                    } @else {
                      <span i18n="synthese.seSontTrompes|@@syntheseSeSontTrompes"
                        >étudiants s’y sont trompés</span
                      >
                    }
                  </li>
                }
              </ul>
            </section>
          }
          @if (auteursDeReponsesLibres().length > 0) {
            <section data-testid="synthese-libres">
              <h3 i18n="synthese.libresTitre|@@syntheseLibresTitre">Réponses libres</h3>
              @for (participant of auteursDeReponsesLibres(); track participant.email) {
                <article>
                  <h4 data-testid="synthese-libres-etudiant">
                    {{ participant.prenom }} {{ participant.nom }}
                  </h4>
                  <dl>
                    @for (libre of participant.reponsesLibres; track $index) {
                      <dt class="texte-servi" data-testid="synthese-libre-question">
                        {{ libelles().activites.get(libre.activityId) ?? libre.enonce }}
                      </dt>
                      <dd data-testid="synthese-libre-reponse">{{ libre.reponse }}</dd>
                    }
                  </dl>
                </article>
              }
            </section>
          }
          @if (auteursDIncidents().length > 0) {
            <section data-testid="synthese-incidents">
              <h3 i18n="synthese.incidentsTitre|@@syntheseIncidentsTitre">Incidents</h3>
              @for (participant of auteursDIncidents(); track participant.email) {
                <article>
                  <h4 data-testid="synthese-incidents-etudiant">
                    {{ participant.prenom }} {{ participant.nom }}
                  </h4>
                  <ul>
                    @for (incident of incidentsLus(participant); track $index) {
                      <li data-testid="synthese-incident">
                        <time data-testid="synthese-incident-heure">{{ incident.heure }}</time>
                        <span data-testid="synthese-incident-type">{{ incident.libelle }}</span>
                      </li>
                    }
                  </ul>
                </article>
              }
            </section>
          }
        </details>
        <button
          type="button"
          class="btn btn-teal"
          data-testid="synthese-export"
          (click)="telecharger()"
          i18n="synthese.export|@@syntheseExport"
        >
          Exporter les réponses en CSV
        </button>
        @if (echecExport() && !effacee()) {
          <p
            data-testid="synthese-export-echec"
            role="alert"
            i18n="synthese.exportEchec|@@syntheseExportEchec"
          >
            Le CSV n’a pas pu être exporté. Réessayez.
          </p>
        }
      }
      @if (effacee()) {
        <p data-testid="synthese-effacee" role="status" i18n="synthese.effacee|@@syntheseEffacee">
          Cette séance est terminée et effacée.
        </p>
      } @else if (echec()) {
        <p data-testid="synthese-echec" role="alert" i18n="synthese.echec|@@syntheseEchec">
          La synthèse n'a pas pu être lue. Rechargez la page, puis réessayez.
        </p>
      }
    </div>
  `,
})
export class CoursSyntheseComponent {
  protected readonly formaterPart = formaterPart;
  readonly sessionId = input.required<string>();

  readonly rapport = signal<RapportSeance | null>(null);
  readonly echecExport = signal(false);
  readonly effacee = signal(false);

  private readonly lectureDuRapport = signal<Chargement>('repos');
  readonly echec = computed(() => this.lectureDuRapport() === 'echec');
  readonly libelles = signal<LibellesDeLaSeance>(AUCUN_LIBELLE);

  readonly vide = computed(() => this.rapport()?.participants.length === 0);

  readonly heureDEffacement = computed(() => {
    const instant = this.rapport()?.effacementLe;
    return instant ? heureCourteDuSite(instant, this.locale) : '';
  });

  readonly classement = computed<readonly LigneClassement[]>(() => {
    const participants = this.rapport()?.participants ?? [];
    const lignes = participants.map((participant) => ({
      participant,
      sansReponse: participant.reponses.length === 0,
    }));
    return [
      ...lignes
        .filter((ligne) => !ligne.sansReponse)
        .sort((gauche, droite) => gauche.participant.completion - droite.participant.completion),
      ...lignes.filter((ligne) => ligne.sansReponse),
    ];
  });

  readonly fragiles = computed(() => this.rapport()?.conceptsFragiles ?? []);

  readonly aRepondu = computed(() => (this.rapport()?.bilan.lignes ?? []).length > 0);

  readonly manquees = computed<readonly QuestionManquee[]>(() =>
    (this.rapport()?.bilan.lignes ?? [])
      .filter(({ erreurs }) => erreurs !== null)
      .slice(0, NOMBRE_DE_QUESTIONS_MANQUEES)
      .map((ligne) => ({ ...ligne, ...this.repriseDe(ligne.questionId) })),
  );

  readonly autresQuestions = computed<readonly LigneDuBilanResponseDto[]>(() => {
    const { lignes = [], sansReponse = [] } = this.rapport()?.bilan ?? {};
    const montrees = new Set(this.manquees().map(({ questionId }) => questionId));
    return [...lignes.filter(({ questionId }) => !montrees.has(questionId)), ...sansReponse];
  });

  readonly confusionsFrequentes = computed(() =>
    (this.rapport()?.resultats.confusions ?? []).slice(0, NOMBRE_CONFUSIONS_FREQUENTES),
  );

  readonly auteursDeReponsesLibres = computed<readonly ParticipantRapporte[]>(() =>
    (this.rapport()?.participants ?? []).filter(
      (participant) => participant.reponsesLibres.length > 0,
    ),
  );

  readonly auteursDIncidents = computed<readonly ParticipantRapporte[]>(() =>
    (this.rapport()?.participants ?? []).filter((participant) => participant.incidents.length > 0),
  );

  private readonly locale = inject(LOCALE_ID);
  private readonly port = inject(FORMATIONS_PORT);
  private readonly document = inject(DOCUMENT);
  private readonly charger = lectureSuivie();

  private readonly chantier = chantierApresRendu(() => this.lire());

  quandStabilise(): Promise<void> {
    return this.chantier;
  }

  protected incidentsLus(participant: ParticipantRapporte): readonly IncidentLu[] {
    return participant.incidents.map((incident) => ({
      heure: heureDuSite(incident.horodatage, this.locale),
      libelle: LIBELLES_DES_INCIDENTS[incident.type],
    }));
  }

  protected telecharger(): void {
    this.echecExport.set(false);
    this.guetterLEffacement(this.port.telechargerRapportCsv(this.sessionId())).subscribe({
      next: ({ nom, contenu }) => telechargerFichier(this.document, contenu, nom, contenu.type),
      error: () => this.echecExport.set(true),
    });
  }

  private repriseDe(questionId: string): Pick<QuestionManquee, 'confusion' | 'lecon'> {
    const resultat = this.rapport()?.resultats.questions.find(
      (question) => question.questionId === questionId,
    );
    const confusion = resultat?.confusions.find(({ id }) => id === resultat.confusionDominante);
    const lecon = this.libelles().ecrans.get(resultat?.remediation?.ecranId ?? '');
    return { confusion: confusion?.libelle ?? null, lecon: lecon ?? null };
  }

  private guetterLEffacement<T>(source: Observable<T>): Observable<T> {
    return source.pipe(
      tap({
        error: (erreur: unknown) => {
          if (erreur instanceof HttpErrorResponse && erreur.status === 404) {
            this.effacee.set(true);
          }
        },
      }),
    );
  }

  private async lire(): Promise<void> {
    await Promise.all([this.lireLeRapport(), this.lireLesLibelles()]);
  }

  private async lireLeRapport(): Promise<void> {
    const rapport = await this.charger(
      this.guetterLEffacement(this.port.lireResultats(this.sessionId())),
      this.lectureDuRapport,
    );
    if (rapport !== null) {
      this.rapport.set(rapport);
    }
  }

  private async lireLesLibelles(): Promise<void> {
    const deroule = await this.charger(this.port.lireDeroule(this.sessionId()));
    if (deroule !== null) {
      this.libelles.set(libellesDeLaSeance(deroule));
    }
  }
}
