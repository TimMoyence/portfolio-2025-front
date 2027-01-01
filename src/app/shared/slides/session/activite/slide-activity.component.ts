import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  InjectionToken,
  input,
  NgZone,
  output,
  Renderer2,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type {
  CorrigeEcranPresentateur,
  ExplicationServie,
} from '../../../../../cours/content/types';
import type {
  EcranContent,
  ReflexionServie,
  ResultatsSeance,
  Role,
} from '../../../../../cours/content/types';
import { texte } from '../../../../../cours/runtime/core/texte/i18n';
import type { Brouillons } from '../../../../../cours/runtime/core/participant/storage';
import { estChaineNonVide, estObjet } from '../../../../../cours/runtime/core/texte/valeurs';
import type { RetourBrique, SyntheseConcept } from '../../../../core/ports/formations.port';
import { aUnePresentation } from '../../visual/presentation-v2';
import { SlideVisualComponent } from '../../visual/slide-visual.component';
import type { DirectEcran, EvenementBrique } from '../contrat-hote';
import { evenementsDe } from './evenements-brique';
import { cleDeReponseLibre, EnvoisDeSeanceService } from './envois-de-seance.service';
import {
  ECRAN_VERROUILLE,
  enoncesDesActivites,
  enteteDeQuestionnaire,
  identifiantsDuMontage,
  type Montage,
  planDeMontage,
  PROPRIETES_PAR_BRIQUE,
  type ReponsesDuQuestionnaire,
} from '../lecture-ecran';
import {
  type ImpressionDeLEcran,
  memeValeur,
  type MontageIdentifie,
  posesDeReinjection,
  type ReponsesLibresDeLEcran,
} from '../reprise/reinjection';

type DonneesFormateur = CorrigeEcranPresentateur | ReponsesDuQuestionnaire | null;

interface MontageActif extends MontageIdentifie {
  readonly element: HTMLElement;
}

@Component({
  selector: 'app-slide-activity',
  standalone: true,
  imports: [SlideVisualComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (entete(); as questionnaire) {
      <header class="slide-activity__entete" data-testid="slide-activity-entete">
        <h2 class="slide-activity__intitule">{{ questionnaire.intitule }}</h2>
        @if (questionnaire.consigne; as consigne) {
          <p class="slide-activity__consigne texte-servi">{{ consigne }}</p>
        }
      </header>
    }
    @if (verrouille()) {
      <div class="slide-activity__verrouille" data-testid="slide-activity-verrouille">
        @if (slide().titre; as titre) {
          <p class="slide-activity__titre">{{ titre }}</p>
        }
        <p class="slide-activity__mention">
          <span>{{ slide().duree }} {{ libelleMinutes }}</span> ·
          <span>{{ libelleVerrouille }}</span>
        </p>
      </div>
    }
    <div
      #host
      class="slide-activity__blocks"
      [hidden]="visual() || verrouille()"
      data-testid="slide-activity-host"
      (fp-numeric-submit)="relayer($event)"
      (fp-vote-submit)="relayer($event)"
      (fp-recall-submit)="relayer($event)"
      (fp-spaced-reponse)="relayer($event)"
      (fp-sheet-submit)="relayer($event)"
      (fp-sheet-evaluation)="relayer($event)"
      (fp-table-build-submit)="relayer($event)"
      (fp-table-build-evaluation)="relayer($event)"
      (fp-cardsort-submit)="relayer($event)"
      (fp-escape-tentative)="relayer($event)"
      (fp-pulse-change)="relayer($event)"
      (fp-challenge-submit)="relayer($event)"
      (fp-worked-submit)="relayer($event)"
      (fp-pro-submit)="relayer($event)"
      (fp-concept4-reglage)="relayer($event)"
      (fp-concept4-evaluation)="relayer($event)"
      (fp-plot-reglage)="relayer($event)"
      (fp-lecon-ouvrir)="relayer($event)"
      (fp-brouillon)="memoriser($event)"
      (fp-block-error)="showError()"
    ></div>
    @if (visual()) {
      <app-slide-visual
        [slide]="slide()"
        [sessionId]="apercu() ? null : sessionId()"
        [jeton]="jeton()"
        [role]="role()"
        [resultats]="resultats()"
        [prioritaire]="prioritaire() || papier()"
        [retours]="retours()"
        [debrief]="debrief()"
        [revele]="revele()"
      />
    }
    @if (unknown()) {
      <p
        class="slide-activity__message"
        role="alert"
        data-testid="slide-activity-unknown"
        i18n="cours.ecranInconnu|@@coursEcranInconnu"
      >
        Cet écran ne peut pas être affiché&nbsp;: son contenu n’est pas reconnu.
      </p>
    }
    @if (error()) {
      <p
        class="slide-activity__message"
        role="alert"
        data-testid="slide-activity-error"
        i18n="cours.ecranEchec|@@coursEcranEchec"
      >
        Les activités de cet écran n’ont pas pu être chargées.
      </p>
    }
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      min-width: 0;
    }

    .slide-activity__blocks {
      display: grid;
      gap: 1rem;
      width: 100%;
      max-width: var(--slide-activity-largeur-max, 72rem);
      margin-inline: auto;
    }

    .slide-activity__entete,
    .slide-activity__verrouille {
      display: grid;
      gap: 0.4rem;
      max-width: 72ch;
      margin: 0 auto 1rem;
    }

    .slide-activity__intitule,
    .slide-activity__titre {
      margin: 0;
      font-family: var(--font-display, Georgia, serif);
      font-size: 1.5rem;
      color: var(--ink);
    }

    .slide-activity__consigne,
    .slide-activity__mention {
      margin: 0;
      color: var(--ink-mute);
    }

    .slide-activity__message {
      max-width: 60ch;
      margin: 2rem auto;
      color: var(--ink-mute);
      text-align: center;
    }

    :host(.slide-activity--questionnaire) .slide-activity__entete {
      max-width: none;
      margin: 0 0 0.75rem;
    }

    :host(.slide-activity--questionnaire) {
      --fp-titre-impose: 1.3rem;
      --fp-marge-carte-imposee: 1.25rem;
    }

    :host(.slide-activity--questionnaire) .slide-activity__blocks {
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
      align-items: start;
      gap: 0.75rem;
      width: 100%;
    }

    :host(.slide-activity--en-colonnes.slide-activity--revelee) .slide-activity__entete {
      margin-block-end: 0.5rem;
      line-height: 1.35;
    }

    :host(.slide-activity--en-colonnes) .slide-activity__blocks {
      display: block;
      columns: 17rem;
      column-gap: 0.75rem;
    }

    :host(.slide-activity--en-colonnes) .slide-activity__blocks:not(:has(> :nth-child(3))) {
      column-count: 2;
    }

    :host(.slide-activity--en-colonnes) .slide-activity__blocks > * {
      display: block;
      break-inside: avoid;
    }

    :host(.slide-activity--en-colonnes) .slide-activity__blocks > :not(:last-child) {
      margin-block-end: 0.75rem;
    }
  `,
  host: {
    '[class.slide-activity--en-colonnes]':
      "entete() !== null && role() === 'presentateur' && !papier()",
    '[class.slide-activity--revelee]': 'revele() || explicationsRevelees().length > 0',
    '[class.slide-activity--questionnaire]': 'entete() !== null',
  },
})
export class SlideActivityComponent {
  readonly slide = input.required<EcranContent>();
  readonly role = input<Role>('etudiant');
  readonly resultats = input<ResultatsSeance | null>(null);
  readonly sessionId = input<string | null>(null);
  readonly jeton = input<string>('');
  readonly retours = input<ReadonlyMap<string, readonly RetourBrique[]>>(new Map());
  readonly direct = input<DirectEcran | null>(null);
  readonly donneesFormateur = input<DonneesFormateur>(null);
  readonly maitrise = input<readonly SyntheseConcept[] | null>(null);
  readonly brouillons = input<Brouillons | null>(null);
  readonly apercu = input(false);
  readonly papier = input(false);
  readonly prioritaire = input(false);
  readonly evenement = output<EvenementBrique>();

  protected readonly visual = computed(() => aUnePresentation(this.slide()));
  protected readonly revele = computed(() => this.direct()?.pilotage.revele === true);
  private readonly envois = inject(EnvoisDeSeanceService);
  private readonly reponsesLibres = computed<ReponsesLibresDeLEcran>(() => {
    const sessionId = this.apercu() ? null : this.sessionId();
    if (sessionId === null) {
      return { textes: {}, etats: {} };
    }
    const ecran = this.slide();
    const etats = this.envois.etatsDesEnvois();
    const activites = [...enoncesDesActivites(ecran).keys()];
    return {
      textes: Object.fromEntries(
        activites.flatMap((id) => {
          const texte = this.envois.texteGarde(sessionId, id);
          return texte === null ? [] : [[id, texte]];
        }),
      ),
      etats: Object.fromEntries(
        activites.flatMap((id) => {
          const etat = etats.get(cleDeReponseLibre(sessionId, ecran.id, id));
          return etat === undefined ? [] : [[id, etat]];
        }),
      ),
    };
  });
  protected readonly debrief = computed<ReflexionServie | null>(() => {
    if (this.role() !== 'presentateur') {
      return this.slide().revelation?.reflexion ?? null;
    }
    return this.direct()?.pilotage.revele === true ? (this.slide().reflexion ?? null) : null;
  });
  private readonly impression = computed<ImpressionDeLEcran | null>(() => {
    if (!this.papier()) {
      return null;
    }
    const slide = this.slide();
    return {
      questions: 'questions' in slide && Array.isArray(slide.questions) ? slide.questions : [],
    };
  });
  protected readonly explicationsRevelees = computed<readonly ExplicationServie[]>(() => {
    const slide = this.slide();
    if (this.role() !== 'presentateur') {
      return slide.revelation?.explications ?? [];
    }
    const toutes: readonly ExplicationServie[] =
      'explications' in slide && Array.isArray(slide.explications) ? slide.explications : [];
    const pilotage = this.direct()?.pilotage;
    return this.papier() || pilotage?.revele === true
      ? toutes
      : toutes.slice(0, pilotage?.explicationsDevoilees ?? 0);
  });
  protected readonly verrouille = computed(() => this.slide().type === ECRAN_VERROUILLE);
  protected readonly entete = computed(() => enteteDeQuestionnaire(this.slide()));
  protected readonly libelleVerrouille = texte('ecran-verrouille');
  protected readonly libelleMinutes = texte('duree-minutes');

  protected readonly unknown = signal(false);
  protected readonly error = signal(false);

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly renderer = inject(Renderer2);
  private readonly zone = inject(NgZone);
  private readonly registerBlocks = inject(REGISTER_SLIDE_BLOCKS);
  private readonly registered = this.registerAfterRender();
  private readonly posees = new WeakMap<HTMLElement, Map<string, unknown>>();
  private montes: readonly MontageActif[] = [];
  private cleDeMontage: string | null = null;
  private dernierEmetteur: EventTarget | null = null;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
    });
    effect(() => {
      this.papier();
      this.scheduleMount(this.slide(), this.role(), this.apercu());
    });
    effect(() => {
      this.retours();
      this.direct();
      this.donneesFormateur();
      this.maitrise();
      this.reponsesLibres();
      untracked(() => this.zone.runOutsideAngular(() => this.reinjecter()));
    });
  }

  protected relayer(event: Event): void {
    if (!(event instanceof CustomEvent)) {
      return;
    }
    this.dernierEmetteur = event.target;
    if (this.apercu()) {
      return;
    }
    for (const evenement of evenementsDe(event.type, event.detail, this.slide().id)) {
      this.evenement.emit(evenement);
    }
  }

  protected memoriser(event: Event): void {
    const brouillons = this.brouillons();
    const cible = event.target;
    if (
      brouillons === null ||
      this.apercu() ||
      !(event instanceof CustomEvent) ||
      !(cible instanceof HTMLElement)
    ) {
      return;
    }
    const detail: unknown = event.detail;
    if (estObjet(detail) && 'valeur' in detail) {
      const { id, valeur } = detail;
      if (estChaineNonVide(id)) {
        brouillons.ecrire(cible.localName, id, valeur);
      }
    }
  }

  protected showError(): void {
    this.viderLHote(false, true);
  }

  private viderLHote(inconnu: boolean, erreur: boolean): void {
    this.clearHost();
    this.unknown.set(inconnu);
    this.error.set(erreur);
  }

  private registerAfterRender(): Promise<boolean> {
    return new Promise<void>((resolve) => afterNextRender(resolve))
      .then(() => this.zone.runOutsideAngular(this.registerBlocks))
      .then(
        () => true,
        () => false,
      );
  }

  private scheduleMount(slide: EcranContent, role: Role, apercu: boolean): void {
    if (aUnePresentation(slide) || slide.type === ECRAN_VERROUILLE) {
      this.viderLHote(false, false);
      return;
    }
    void this.registered.then((registered) => {
      if (this.destroyed) {
        return;
      }
      if (!registered) {
        this.error.set(true);
        return;
      }
      this.zone.runOutsideAngular(() => this.mount(slide, role, apercu));
    });
  }

  private mount(slide: EcranContent, role: Role, apercu: boolean): void {
    const plan = planDeMontage(slide);
    if (plan === null) {
      this.viderLHote(true, false);
      return;
    }
    const cle = `${slide.id}|${role}|${String(apercu)}|${String(this.papier())}|${plan.map((montage) => montage.brique).join(',')}`;
    try {
      if (cle === this.cleDeMontage && this.montes.length === plan.length) {
        this.montes = this.montes.map((actif, rang) => this.mettreAJour(actif, plan[rang]));
      } else {
        this.clearHost();
        this.montes = plan.map((montage) => this.creer(montage, role, apercu));
        this.cleDeMontage = cle;
      }
      this.unknown.set(false);
      this.error.set(false);
      this.reinjecter();
    } catch {
      this.showError();
    }
  }

  private creer(montage: Montage, role: Role, apercu: boolean): MontageActif {
    const element: HTMLElement = this.renderer.createElement(montage.brique);
    this.renderer.setAttribute(element, 'data-cours-role', role);
    if (apercu) {
      this.renderer.setAttribute(element, 'data-apercu', '');
    }
    if (this.papier()) {
      this.renderer.setAttribute(element, 'data-papier', '');
    }
    this.poserLesDonnees(element, montage.brique, montage.donnees);
    const actif: MontageActif = {
      brique: montage.brique,
      donnees: montage.donnees,
      identifiants: identifiantsDuMontage(montage),
      element,
    };
    this.reprendreLeBrouillon(actif, role, apercu);
    this.renderer.appendChild(this.host().nativeElement, element);
    return actif;
  }

  private mettreAJour(actif: MontageActif, montage: Montage): MontageActif {
    this.poserLesDonnees(actif.element, montage.brique, montage.donnees);
    return { ...actif, donnees: montage.donnees, identifiants: identifiantsDuMontage(montage) };
  }

  private poserLesDonnees(element: HTMLElement, brique: string, donnees: Montage['donnees']): void {
    for (const propriete of PROPRIETES_PAR_BRIQUE[brique] ?? []) {
      if (Object.hasOwn(donnees, propriete)) {
        this.poser(element, propriete, donnees[propriete]);
      }
    }
  }

  private reprendreLeBrouillon(actif: MontageActif, role: Role, apercu: boolean): void {
    const brouillons = this.brouillons();
    const identifiant = actif.identifiants.at(0);
    if (brouillons === null || apercu || role !== 'etudiant' || identifiant === undefined) {
      return;
    }
    const brouillon = brouillons.lire(actif.brique, identifiant);
    if (brouillon !== null && brouillon !== undefined) {
      this.poser(actif.element, 'brouillon', brouillon);
    }
  }

  private reinjecter(): void {
    if (this.montes.length === 0) {
      return;
    }
    const retours = this.retours().get(this.slide().id) ?? [];
    const explications = this.explicationsRevelees();
    const parQuestion = this.entete() !== null;
    try {
      for (const actif of this.montes) {
        const poses = posesDeReinjection(actif, {
          retours,
          direct: this.direct(),
          revelation: this.slide().revelation ?? null,
          role: this.role(),
          donneesFormateur: this.donneesFormateur(),
          maitrise: this.maitrise(),
          dernierEmetteur: actif.element === this.dernierEmetteur,
          papier: this.impression(),
          explications: parQuestion
            ? explications.filter(({ reference }) => actif.identifiants.includes(reference))
            : explications,
          reponsesLibres: this.reponsesLibres(),
        });
        for (const [propriete, valeur] of poses) {
          this.poser(actif.element, propriete, valeur);
        }
      }
    } catch {
      this.showError();
    }
  }

  private poser(element: HTMLElement, propriete: string, valeur: unknown): void {
    const connues = this.posees.get(element) ?? new Map<string, unknown>();
    if (connues.has(propriete) && memeValeur(connues.get(propriete), valeur)) {
      return;
    }
    connues.set(propriete, valeur);
    this.posees.set(element, connues);
    this.renderer.setProperty(element, propriete, valeur);
  }

  private clearHost(): void {
    const host = this.host().nativeElement;
    for (const child of Array.from(host.childNodes)) {
      this.renderer.removeChild(host, child);
    }
    this.montes = [];
    this.cleDeMontage = null;
  }
}

const REGISTER_SLIDE_BLOCKS = new InjectionToken<() => Promise<void>>('REGISTER_SLIDE_BLOCKS', {
  providedIn: 'root',
  factory: () => async () => {
    const { registerCoursBlocks } =
      await import('../../../../../cours/runtime/core/ecran/register');
    await registerCoursBlocks();
  },
});
