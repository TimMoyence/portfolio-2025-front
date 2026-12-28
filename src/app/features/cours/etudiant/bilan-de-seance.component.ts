import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { rubriquesDuBilan } from '../../../../cours/runtime/blocks/rendu/bilan';
import {
  type BilanDeSeance,
  BilanRefuse,
  type FichierTelecharge,
  FORMATIONS_PORT,
} from '../../../core/ports/formations.port';
import { telechargerFichier } from '../../../shared/utils/telechargement.utils';

@Component({
  selector: 'app-bilan-de-seance',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (terminee() && !effacee()) {
      <p
        class="student-status"
        data-testid="etudiant-fin"
        role="status"
        i18n="cours.fin|@@coursFin"
      >
        Séance terminée.
      </p>
    }
    @if (refus(); as motif) {
      <div class="student-bilan__refus" role="alert">
        <p data-testid="bilan-refus">{{ motif.message }}</p>
        @if (!effacee()) {
          <button
            type="button"
            class="btn btn-teal"
            data-testid="bilan-reessayer"
            (click)="charger()"
            i18n="cours.reessayerSujet|@@coursReessayerSujet"
          >
            Réessayer
          </button>
        }
      </div>
    } @else if (bilan() === null) {
      <p role="status" data-testid="bilan-chargement" i18n="@@coursBilanChargement">
        Chargement de votre bilan…
      </p>
    }
    @if (bilan() !== null) {
      <header class="student-bilan__entete">
        <h3 i18n="@@coursBilanTitre">Mon bilan</h3>
        <p data-testid="bilan-avertissement" i18n="@@coursBilanAvertissement">
          Téléchargez-le maintenant&nbsp;: il disparaît quand vous quittez cette page.
        </p>
        @if (pdf(); as fichier) {
          <button
            type="button"
            class="btn btn-teal"
            data-testid="bilan-telecharger"
            (click)="telecharger(fichier)"
            i18n="@@coursBilanTelecharger"
          >
            Télécharger mon bilan
          </button>
        }
      </header>
      @for (rubrique of rubriques(); track rubrique.marque) {
        <section [attr.data-testid]="rubrique.marque">
          <h4>{{ rubrique.titre }} · {{ rubrique.questions.length }}</h4>
          <ul>
            @for (question of rubrique.questions; track question.questionId) {
              <li data-testid="bilan-question">
                <p class="student-bilan__enonce">{{ question.enonce }}</p>
                @if (question.mention; as mention) {
                  <p class="student-bilan__mention">{{ mention }}</p>
                }
                @for (ligne of question.lignes; track ligne.libelle) {
                  <p>
                    <strong>{{ ligne.libelle }}</strong> {{ ligne.texte }}
                  </p>
                }
              </li>
            }
          </ul>
        </section>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      flex: 1 1 auto;
      min-block-size: 0;
      overflow: auto;
      inline-size: min(100%, 60rem);
      margin-inline: auto;
      padding: 1rem;
    }

    .student-bilan__entete,
    .student-bilan__refus {
      display: grid;
      gap: 0.75rem;
      justify-items: start;
      margin-block: 1rem;
    }

    h3 {
      font-size: 1.75rem;
    }

    h4 {
      margin-block: 1.5rem 0.75rem;
      font-size: 1.25rem;
    }

    ul {
      display: grid;
      gap: 0.75rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      gap: 0.35rem;
      padding: 1rem;
      border: 1px solid var(--line);
      border-radius: var(--r);
      background: #fff;
      overflow-wrap: anywhere;
    }

    li p {
      margin: 0;
      white-space: pre-line;
    }

    .student-bilan__enonce {
      font-weight: 600;
    }

    .student-bilan__mention {
      color: var(--teal-ink);
    }
  `,
})
export class BilanDeSeanceComponent {
  readonly sessionId = input.required<string>();
  readonly jeton = input.required<string>();
  readonly terminee = input(false);

  private readonly port = inject(FORMATIONS_PORT);
  private readonly document = inject(DOCUMENT);
  private lecture = 0;

  protected readonly bilan = signal<BilanDeSeance | null>(null);
  protected readonly pdf = signal<FichierTelecharge | null>(null);
  protected readonly refus = signal<BilanRefuse | null>(null);
  protected readonly effacee = computed(() => this.refus()?.motif === 'effacee');

  protected readonly rubriques = computed(() => {
    const bilan = this.bilan();
    return bilan === null ? [] : rubriquesDuBilan(bilan);
  });

  constructor() {
    effect(() => {
      this.sessionId();
      this.jeton();
      this.terminee();
      untracked(() => {
        this.pdf.set(null);
        void this.charger();
      });
    });
  }

  protected async charger(): Promise<void> {
    this.lecture += 1;
    const lecture = this.lecture;
    const siCourante = (poser: () => void): void => {
      if (lecture === this.lecture && !this.effacee()) {
        poser();
      }
    };
    this.refus.set(null);
    const refuser = (erreur: unknown): void =>
      siCourante(() => {
        this.refus.set(erreur instanceof BilanRefuse ? erreur : new BilanRefuse('indisponible', 0));
        if (this.effacee()) {
          this.bilan.set(null);
        }
      });
    await Promise.all([
      firstValueFrom(this.port.lireBilan(this.sessionId(), this.jeton())).then(
        (bilan) => siCourante(() => this.bilan.set(bilan)),
        refuser,
      ),
      firstValueFrom(this.port.telechargerBilan(this.sessionId(), this.jeton())).then(
        (pdf) => siCourante(() => this.pdf.set(pdf)),
        refuser,
      ),
    ]);
  }

  protected telecharger({ nom, contenu }: FichierTelecharge): void {
    telechargerFichier(this.document, contenu, nom, 'application/pdf');
  }
}
