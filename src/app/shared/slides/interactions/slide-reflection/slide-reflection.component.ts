import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  computed,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ReflexionServie } from '../../../../../cours/content/types';
import {
  dureeMonotoneDepuis,
  instantMonotone,
} from '../../../../../cours/runtime/core/saisie/duree';
import { suivreLaSaisie } from '../../../../../cours/runtime/core/saisie/zone-de-saisie';
import { PRESENTATION_PORT } from '../../../../core/ports/presentation.port';
import { readInputValue } from '../../../utils/dom-event.utils';
import {
  causeDuRefusLu,
  type EtatEnvoiLibre,
  ETATS_EN_FILE,
  estUnRefus,
} from '../../../../../cours/runtime/core/envoi/etat-libre';
import { texte } from '../../../../../cours/runtime/core/texte/i18n';
import {
  cleDeReponseLibre,
  EnvoisDeSeanceService,
} from '../../session/activite/envois-de-seance.service';
import { estTexteNonVide } from '../../../../../cours/runtime/core/texte/valeurs';
import { chargerInteraction } from '../interactions.util';
import type { ModeInteraction } from '../mode-interaction';

export interface ReflectionInteraction {
  id?: string;
  slideId?: string;
  type: 'reflection';
  question?: string;
  prompt?: string;
  placeholder?: string;
  context?: string;
  competency?: string;
  expected?: string;
  nextAction?: string;
}

type EtatEnvoi = 'repos' | Exclude<EtatEnvoiLibre, 'vide'>;

function etatAffiche(etat: EtatEnvoiLibre): EtatEnvoi {
  return etat === 'vide' ? 'repos' : etat;
}

@Component({
  selector: 'app-slide-reflection',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './slide-reflection.component.html',
  styleUrl: './slide-reflection.component.scss',
})
export class SlideReflectionComponent implements OnInit {
  readonly slug = input<string>('');
  readonly interactionId = input<string>('');
  readonly promptData = input<ReflectionInteraction | null>(null);
  readonly showCompetency = input<boolean>(false);
  readonly screenId = input<string>('');
  readonly sessionId = input<string | null>(null);
  readonly jeton = input<string>('');
  readonly mode = input<ModeInteraction>('apercu');
  readonly debrief = input<ReflexionServie | null>(null);
  readonly revele = input(false);

  protected readonly reflection = signal<ReflectionInteraction | null>(null);
  protected readonly activeReflection = computed(() => this.promptData() ?? this.reflection());
  protected readonly error = signal<boolean>(false);
  protected readonly value = signal<string>('');
  protected readonly vide = computed(() => !estTexteNonVide(this.value()));
  protected readonly saveState = signal<EtatEnvoi>('repos');
  protected readonly bloquee = computed(() => this.vide() || this.saveState() === 'envoi');
  protected readonly garde = computed(() => {
    const sessionId = this.seanceCourante();
    return sessionId === null ? null : this.envois.texteGarde(sessionId, this.activiteCourante());
  });
  protected readonly enEdition = signal(false);
  private readonly editionInterrompue = computed(() => this.enEdition() && this.revele());
  protected readonly figee = computed(
    () => this.garde() !== null && (!this.enEdition() || this.revele()),
  );
  protected readonly etatVisible = computed<EtatEnvoi>(() => {
    if (this.editionInterrompue()) {
      return 'phase_fermee';
    }
    return this.saveState() === 'repos' && this.figee() ? 'enregistre' : this.saveState();
  });
  protected readonly modifiable = computed(() => !this.revele() && !estUnRefus(this.saveState()));
  protected readonly refusLu = computed(() => {
    const etat = this.etatVisible();
    return this.garde() !== null && estUnRefus(etat) && etat !== 'seance_non_demarree'
      ? causeDuRefusLu(etat)
      : null;
  });
  protected readonly phaseFermeeNonEnregistree = texte('reflexion-phase-fermee-non-enregistree');

  private readonly port = inject(PRESENTATION_PORT, { optional: true });
  private readonly envois = inject(EnvoisDeSeanceService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly startedAt = instantMonotone();
  private readonly zone = viewChild<ElementRef<HTMLTextAreaElement>>('zone');

  constructor() {
    afterRenderEffect((onCleanup) => {
      this.garde();
      const zone = this.zone()?.nativeElement;
      if (zone !== undefined) {
        onCleanup(suivreLaSaisie(zone));
      }
    });
    effect(() => {
      const sessionId = this.seanceCourante();
      if (sessionId !== null) {
        this.afficherLEtat(this.envois.etatsDesEnvois().get(this.cleCourante(sessionId)));
      }
    });
  }

  ngOnInit(): void {
    this.load();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.reprendre);
      this.destroyRef.onDestroy(() => window.removeEventListener('online', this.reprendre));
    }
    void this.reprendre();
  }

  protected async save(): Promise<void> {
    const sessionId = this.seanceCourante();
    if (this.bloquee() || sessionId === null) {
      return;
    }
    const response = this.value().trim();
    this.saveState.set('envoi');
    const etat = await this.envois.envoyer(sessionId, this.jeton(), {
      screenId: this.screenId(),
      activityId: this.activiteCourante(),
      response,
      dureeMs: dureeMonotoneDepuis(this.startedAt),
    });
    this.saveState.set(etatAffiche(etat));
    if (etat !== 'vide') {
      this.enEdition.set(false);
    }
  }

  protected modifier(): void {
    this.value.set(this.garde() ?? '');
    this.enEdition.set(true);
  }

  private readonly reprendre = async (): Promise<void> => {
    const sessionId = this.seanceCourante();
    if (sessionId === null) return;
    const cle = this.cleCourante(sessionId);
    this.afficherLEtat((await this.envois.reprendre(sessionId, this.jeton())).get(cle));
  };

  private seanceCourante(): string | null {
    return this.mode() === 'seance' ? this.sessionId() : null;
  }

  private activiteCourante(): string {
    return this.activeReflection()?.id ?? this.interactionId();
  }

  private cleCourante(sessionId: string): string {
    return cleDeReponseLibre(sessionId, this.screenId(), this.activiteCourante());
  }

  private afficherLEtat(etat: EtatEnvoiLibre | undefined): void {
    if (etat !== undefined) {
      this.saveState.set(etatAffiche(etat));
    }
  }

  protected onInput(evenement: Event): void {
    this.value.set(readInputValue(evenement));
    if (!ETATS_EN_FILE.includes(this.saveState())) {
      this.saveState.set('repos');
    }
  }

  protected promptText(): string {
    const r = this.activeReflection();
    if (r === null) return '';
    return r.question ?? r.prompt ?? '';
  }

  private load(): void {
    chargerInteraction<ReflectionInteraction>({
      enLigne: this.promptData(),
      port: this.port,
      slug: this.slug(),
      type: 'reflection',
      interactionId: this.interactionId(),
      cible: this.reflection,
      erreur: this.error,
      destroyRef: this.destroyRef,
    });
  }
}
