import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  PLATFORM_ID,
  signal,
  type TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import type { Observable } from 'rxjs';
import type { EcranContent, ResultatsSeance, Role } from '../../../../cours/content/types';
import type { Brouillons } from '../../../../cours/runtime/core/participant/storage';
import { bornerEntre } from '../../../../cours/runtime/core/texte/valeurs';
import type {
  FichierTelecharge,
  RetourBrique,
  SyntheseConcept,
} from '../../../core/ports/formations.port';
import { type LimiteDeDebit, messageDeLaLimite } from '../../../core/models/limite-de-debit';
import { limiteDuRefus, PieceJointeRefusee } from '../../../core/ports/formations.port';
import { telechargerFichier } from '../../utils/telechargement.utils';
import type { DirectEcran, EvenementBrique } from './contrat-hote';
import { extraireDuRenvoi } from './reprise/extrait-du-renvoi';
import { SlideActivityComponent } from './activite/slide-activity.component';
import { reductionPourTenir } from './activite/tenir-dans-sa-place.directive';
import { SlideComponent } from '../deck/slide.component';
import { arrondi } from '../../../../cours/runtime/blocks/saisie/reglable';

export type CoursPresentationMode = 'etudiant' | 'formateur' | 'projection';

export type TelechargementDePieceJointe = (ecranId: string) => Observable<FichierTelecharge>;

interface LimiteDuTelechargement {
  readonly limite: LimiteDeDebit;
}

type EtatDuTelechargement = 'pret' | 'en-cours' | 'echec' | 'retenue' | LimiteDuTelechargement;

function attenteDuRefus(erreur: unknown): LimiteDuTelechargement | null {
  const limite = limiteDuRefus(erreur);
  return limite === null ? null : { limite };
}

function issueDuRefus(erreur: unknown): 'echec' | 'retenue' {
  return erreur instanceof PieceJointeRefusee && erreur.motif === 'retenue' ? 'retenue' : 'echec';
}

interface PieceJointeAffichee {
  readonly libelle: string;
  readonly fichier: string | null;
}

const LARGEUR_DE_TOILE = 1280;
const HAUTEUR_DE_TOILE = 720;
const PART_DU_RENVOI_POURCENT = 60;
const PART_DU_RENVOI_REDUIT_POURCENT = 40;
const LARGEUR_COMPACTE = 700;
const ECHELLE_LISIBLE = 0.8;
const ECHELLE_DU_RENVOI_AVANT_MESURE = 0.46;
const MARGES_DE_LA_TOILE_DU_RENVOI = 48;
const MARGES_EN_LIGNE_DE_LA_TOILE_DU_RENVOI = 64;
const LARGEUR_MINIMALE_DU_RENVOI = 720;
const PAS_D_ELARGISSEMENT_DU_RENVOI = 1.15;
const ELARGISSEMENT_MAXIMAL = 2;
const ELARGISSEMENT_MINIMAL = 0.65;
const GAIN_D_ELARGISSEMENT_UTILE = 0.05;
const ESSAIS_D_ELARGISSEMENT = 10;
const ECART_ENTRE_ESSAIS = 0.015;
const PAS_D_AFFINAGE = [0.03, 0.06];
const ECHELLE_A_AMELIORER = 1.125;
const ECHELLE_MINIMALE_AVEC_RENVOI = 0.89;
const REMPLISSAGE_MINIMAL = 0.6;
const PRECISION_D_ELARGISSEMENT = 0.001;
const FICHIER_DE_PIECE_JOINTE =
  /^\/assets\/cours\/[a-z0-9-]+\/[A-Za-z0-9_-]+\.[0-9a-f]{8}\.(xlsx|csv|pdf)$/;

interface Mesure {
  readonly largeur: number;
  readonly hauteur: number;
}

interface MesureDuRenvoi extends Mesure {
  readonly deborde: boolean;
}

function elementsDe(racine: ParentNode): readonly Element[] {
  return [...racine.children].flatMap((element) => [
    element,
    ...elementsDe(element),
    ...(element.shadowRoot === null ? [] : elementsDe(element.shadowRoot)),
  ]);
}

function debordementEnLargeur(contenu: HTMLElement): number {
  return elementsDe(contenu).reduce((exces, element) => {
    if (element.scrollWidth <= element.clientWidth + 1) {
      return exces;
    }
    const { overflowX } = getComputedStyle(element);
    const defileur = (overflowX === 'auto' || overflowX === 'scroll') && element.checkVisibility();
    return defileur
      ? Math.max(exces, element.scrollWidth / Math.max(1, element.clientWidth))
      : exces;
  }, 1);
}

@Component({
  selector: 'app-cours-presentation',
  standalone: true,
  imports: [NgTemplateOutlet, SlideActivityComponent, SlideComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (slide(); as current) {
      @for (screen of [current]; track screen.id) {
        <div class="cours-cadre" #cadre data-testid="cours-cadre">
          <div
            class="cours-toile"
            data-testid="cours-toile"
            [class.cours-toile--renvoi]="renvoiAffiche() !== null"
            [style.transform]="transformation()"
            [style.block-size.px]="hauteurDeToile()"
          >
            <div class="cours-toile__scene">
              @if (compacte() && renvoiAffiche() !== null) {
                <button
                  type="button"
                  class="cours-document"
                  data-testid="cours-document"
                  (click)="documentOuvert.set(!documentOuvert())"
                >
                  @if (documentOuvert()) {
                    <span i18n="@@coursDocumentFermer">Revenir à la question</span>
                  } @else {
                    <span i18n="@@coursDocumentOuvrir">Voir le document</span>
                  }
                </button>
              }
              <div
                class="cours-toile__principal"
                #principal
                [class.cours-toile__replie]="compacte() && documentOuvert()"
              >
                <div
                  class="cours-toile__contenu"
                  #contenu
                  data-testid="cours-contenu"
                  [style.transform]="ajustement()"
                  [style.inline-size.%]="etalement()?.largeur"
                  [style.min-block-size.%]="etalement()?.hauteur"
                  [style.--part-de-toile]="partDeToile()"
                  [style.margin-inline-start.%]="etalement()?.retrait"
                >
                  <app-slide #diapositive [id]="screen.id">
                    <app-slide-activity
                      [slide]="screen"
                      [role]="role()"
                      [resultats]="resultats()"
                      [sessionId]="sessionId()"
                      [jeton]="jeton()"
                      [retours]="retours()"
                      [direct]="direct()"
                      [donneesFormateur]="$any(donneesFormateur())"
                      [maitrise]="maitrise()"
                      [brouillons]="brouillons()"
                      (evenement)="evenement.emit($event)"
                    />
                    @if (pieceJointe(); as piece) {
                      @if (mode() === 'projection') {
                        <p class="cours-piece-jointe" data-testid="cours-piece-jointe">
                          <span i18n="@@coursPieceJointeSurLePoste">Sur votre poste&nbsp;:</span>
                          {{ piece.libelle }}
                        </p>
                      } @else if (piece.fichier !== null) {
                        <a
                          class="cours-piece-jointe cours-piece-jointe--lien"
                          data-testid="cours-piece-jointe"
                          [href]="piece.fichier"
                          download
                        >
                          <span i18n="@@coursPieceJointeTelecharger">Télécharger</span>
                          {{ piece.libelle }}
                        </a>
                      } @else {
                        <button
                          type="button"
                          class="cours-piece-jointe cours-piece-jointe--lien"
                          data-testid="cours-piece-jointe"
                          [disabled]="etatDuTelechargement() === 'en-cours'"
                          (click)="telechargerLaPieceReservee()"
                        >
                          <span i18n="@@coursPieceJointeTelecharger">Télécharger</span>
                          {{ piece.libelle }}
                        </button>
                        @if (
                          etatDuTelechargement() === 'echec' || limiteDuTelechargement() !== null
                        ) {
                          <p
                            class="cours-piece-jointe-echec"
                            role="alert"
                            data-testid="cours-piece-jointe-echec"
                          >
                            @if (limiteDuTelechargement(); as limite) {
                              {{ limite }}
                            } @else if (mode() === 'formateur') {
                              <ng-container i18n="@@coursPieceJointeEchecPupitre">
                                Téléchargement impossible&nbsp;: réessayez.
                              </ng-container>
                            } @else {
                              <ng-container i18n="@@coursPieceJointeEchec">
                                Téléchargement impossible&nbsp;: réessayez, ou demandez le classeur
                                au formateur.
                              </ng-container>
                            }
                          </p>
                        }
                        @if (etatDuTelechargement() === 'retenue') {
                          <p
                            class="cours-piece-jointe-retenue"
                            role="status"
                            data-testid="cours-piece-jointe-retenue"
                            i18n="@@coursPieceJointeRetenue"
                          >
                            Classeur disponible plus tard.
                          </p>
                        }
                      }
                    }
                  </app-slide>
                </div>
              </div>
              @if (renvoiAffiche(); as reference) {
                <aside
                  class="cours-renvoi"
                  data-testid="cours-renvoi"
                  [class.cours-toile__replie]="compacte() && !documentOuvert()"
                  [style.transform]="suiviDuRenvoi()"
                >
                  <p class="cours-renvoi__legende" i18n="@@coursRenvoiLegende">
                    Diapositive commentée
                  </p>
                  <div class="cours-renvoi__cadre" #renvoiCadre>
                    <div
                      class="cours-renvoi__toile"
                      [style.transform]="transformationDuRenvoi()"
                      [style.inline-size.px]="toileDuRenvoi()?.largeur"
                      [style.block-size.px]="toileDuRenvoi()?.hauteur"
                    >
                      <app-slide-activity
                        #renvoiContenu
                        [slide]="reference"
                        [role]="role()"
                        [apercu]="true"
                      />
                    </div>
                  </div>
                </aside>
              }
            </div>
            @if (surimpression(); as calque) {
              <div class="cours-toile__calque">
                <ng-container *ngTemplateOutlet="calque" />
              </div>
            }
          </div>
        </div>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      inline-size: 100%;
      min-inline-size: 0;
      block-size: 100%;
    }

    app-slide {
      display: block;
      inline-size: 100%;
      min-inline-size: 0;
    }

    .cours-cadre {
      position: relative;
      inline-size: 100%;
      block-size: 100%;
      min-block-size: 0;
      overflow: hidden;
    }

    .cours-toile {
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 0;
      inline-size: ${LARGEUR_DE_TOILE}px;
      block-size: ${HAUTEUR_DE_TOILE}px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform-origin: 0 0;
      color: var(--ink, #0a1220);
      background: var(--givre, #f6f9fc);
    }

    .cours-toile__scene {
      display: flex;
      flex: 1 1 0;
      min-block-size: 0;
      inline-size: 100%;
    }

    .cours-toile__calque {
      flex: none;
      inline-size: 100%;
    }

    .cours-toile__principal {
      flex: 1 1 0;
      min-inline-size: 0;
      box-sizing: border-box;
      padding: 1.5rem 2rem;
      container-type: size;
      overflow: hidden;
    }

    .cours-toile__contenu {
      --slide-marge-bloc: 0px;
      --slide-marge-ligne: 0px;
      --slide-activity-largeur-max: none;
      --fp-densite-imposee: 0.75;
      display: flex;
      flex-direction: column;
      justify-content: safe center;
      min-block-size: 100%;
      transform-origin: 50% 0;
    }

    :host(:not(.cours-presentation--etudiant)) .cours-toile__contenu {
      --slide-texte-largeur-max: none;
      --slide-hauteur-du-cadre: calc(100cqh * var(--part-de-toile, 1));
      --slide-hauteur-de-toile: calc(100cqh * var(--part-de-toile, 1));
      --fp-hauteur-de-toile-imposee: calc(100cqh * var(--part-de-toile, 1));
    }

    .cours-piece-jointe {
      display: inline-block;
      margin: 1rem 0 0;
      padding: 0.6rem 1.1rem;
      border: 1px solid rgba(10, 18, 32, 0.16);
      border-radius: 0.5rem;
      color: var(--ink, #0a1220);
      background: var(--paper, #ffffff);
      font-family: inherit;
      font-size: 1rem;
      line-height: 1.3;
      text-align: center;
    }

    .cours-piece-jointe:disabled {
      cursor: progress;
      opacity: 0.6;
    }

    .cours-piece-jointe-echec,
    .cours-piece-jointe-retenue {
      margin: 0.5rem 0 0;
      font-size: 0.95rem;
      line-height: 1.3;
    }

    .cours-piece-jointe-echec {
      color: var(--fp-erreur, #9b2c1f);
    }

    .cours-piece-jointe--lien {
      text-decoration: none;
      cursor: pointer;
    }

    .cours-piece-jointe--lien:hover,
    .cours-piece-jointe--lien:focus-visible {
      border-color: var(--ink, #0a1220);
    }

    .cours-piece-jointe span {
      font-weight: 600;
    }

    .cours-piece-jointe--lien span {
      text-decoration: underline;
    }

    .cours-toile--renvoi .cours-toile__contenu {
      --fp-densite-imposee: 0.6;
      --fp-echelle-imposee: 1;
      --fp-titre-impose: 1.3rem;
      --fp-marge-carte-imposee: 1rem;
      --fp-cardsort-zone-min: 130px;
      --slide-stats-colonne-min: 160px;
      --slide-stats-gouttiere: 1.5rem;
    }

    .cours-toile--renvoi .cours-toile__principal {
      padding-inline-end: 1rem;
    }

    .cours-renvoi {
      display: flex;
      flex: 0 0 ${PART_DU_RENVOI_POURCENT}%;
      min-inline-size: 0;
      flex-direction: column;
      justify-content: center;
      gap: 0.5rem;
      box-sizing: border-box;
      padding: 1rem 1.5rem 1rem 1rem;
      border-inline-start: 1px solid rgba(10, 18, 32, 0.12);
    }

    :host(.cours-presentation--renvoi-reduit) .cours-renvoi {
      flex-basis: ${PART_DU_RENVOI_REDUIT_POURCENT}%;
    }

    .cours-renvoi__legende {
      margin: 0;
      color: #566476;
      font-size: 0.85rem;
      font-weight: 600;
    }

    .cours-renvoi__cadre {
      position: relative;
      box-sizing: border-box;
      flex: 1 1 0;
      min-block-size: 0;
      inline-size: 100%;
      overflow: hidden;
      border: 1px solid rgba(10, 18, 32, 0.16);
      border-radius: 0.5rem;
      background: var(--givre, #f6f9fc);
    }

    .cours-renvoi__toile {
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 0;
      inline-size: ${LARGEUR_DE_TOILE}px;
      block-size: ${HAUTEUR_DE_TOILE}px;
      box-sizing: border-box;
      padding: 1.5rem 2rem;
      container-type: size;
      overflow: hidden;
      transform: scale(${ECHELLE_DU_RENVOI_AVANT_MESURE});
      transform-origin: 0 0;
      pointer-events: none;
    }

    .cours-renvoi__toile app-slide-activity {
      display: block;
    }

    :host(.cours-presentation--formateur) {
      block-size: auto;
    }

    :host(.cours-presentation--formateur) .cours-cadre {
      block-size: auto;
      aspect-ratio: 16 / 9;
    }

    :host(.cours-presentation--compacte) .cours-cadre {
      block-size: auto;
      overflow: visible;
    }

    :host(.cours-presentation--compacte) .cours-toile {
      position: static;
      inline-size: 100%;
      block-size: auto;
      overflow: visible;
    }

    :host(.cours-presentation--compacte) .cours-toile__scene {
      flex: none;
      flex-direction: column;
    }

    :host(.cours-presentation--compacte) .cours-toile__principal {
      flex: none;
      block-size: auto;
      overflow: visible;
      padding: 1rem;
      container: toile-compacte / inline-size;
    }

    :host(.cours-presentation--defilante) .cours-cadre {
      overflow-x: clip;
      overflow-y: visible;
    }

    :host(.cours-presentation--defilante) .cours-toile,
    :host(.cours-presentation--defilante) .cours-toile__principal {
      overflow: visible;
    }

    :host(.cours-presentation--compacte) .cours-toile__replie {
      display: none;
    }

    .cours-document {
      position: sticky;
      z-index: 1;
      inset-block-start: 0;
      min-block-size: 2.75rem;
      margin: 0.5rem 1rem 0;
      border: 1px solid var(--teal-ink);
      border-radius: 0.5rem;
      background: #fff;
      color: var(--teal-ink);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }

    .cours-document:focus-visible {
      outline: 3px solid var(--teal-ink);
      outline-offset: 2px;
    }

    :host(.cours-presentation--compacte) .cours-renvoi__legende {
      display: none;
    }

    :host(.cours-presentation--compacte) .cours-renvoi {
      flex-basis: auto;
      padding: 1rem 1rem 0;
      border-inline-start: 0;
    }

    :host(.cours-presentation--compacte) .cours-renvoi__cadre {
      flex: none;
      overflow: visible;
      border-width: 0 0 1px;
      border-radius: 0;
      background: none;
    }

    :host(.cours-presentation--compacte) .cours-renvoi__toile {
      position: static;
      inline-size: auto;
      block-size: auto;
      padding: 0 0 1rem;
      container: toile-compacte / inline-size;
      overflow: visible;
      transform: none;
      pointer-events: auto;
    }
  `,
  host: {
    '[class.cours-presentation--etudiant]': "mode() === 'etudiant'",
    '[class.cours-presentation--projection]': "mode() === 'projection'",
    '[class.cours-presentation--formateur]': "mode() === 'formateur'",
    '[class.cours-presentation--compacte]': 'compacte()',
    '[class.cours-presentation--defilante]': 'defilante()',
    '[class.cours-presentation--renvoi-reduit]': 'renvoiReduit()',
    '[class.cours-presentation--renvoi-masque]': 'renvoiMasque()',
  },
})
export class CoursPresentationComponent {
  readonly mode = input<CoursPresentationMode>('etudiant');
  readonly slide = input<EcranContent | null>(null);
  readonly resultats = input<ResultatsSeance | null>(null);
  readonly sessionId = input<string | null>(null);
  readonly jeton = input('');
  readonly retours = input<ReadonlyMap<string, readonly RetourBrique[]>>(new Map());
  readonly direct = input<DirectEcran | null>(null);
  readonly donneesFormateur = input<unknown>(null);
  readonly maitrise = input<readonly SyntheseConcept[] | null>(null);
  readonly brouillons = input<Brouillons | null>(null);
  readonly renvoi = input<EcranContent | null>(null);
  readonly surimpression = input<TemplateRef<unknown> | null>(null);
  readonly telechargement = input<TelechargementDePieceJointe | null>(null);
  readonly evenement = output<EvenementBrique>();

  private readonly cadreObserve = viewChild<ElementRef<HTMLElement>>('cadre');
  private readonly principalObserve = viewChild<ElementRef<HTMLElement>>('principal');
  private readonly contenuObserve = viewChild<ElementRef<HTMLElement>>('contenu');
  private readonly diapositiveObservee = viewChild('diapositive', { read: ElementRef });
  private readonly renvoiObserve = viewChild<ElementRef<HTMLElement>>('renvoiCadre');
  private readonly contenuDuRenvoiObserve = viewChild('renvoiContenu', { read: ElementRef });
  private readonly navigateur = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);
  private readonly injecteur = inject(Injector);
  private readonly cadre = signal<Mesure | null>(null);
  private readonly place = signal<number | null>(null);
  private readonly hauteurDuContenu = signal<number | null>(null);
  private readonly cadreDuRenvoi = signal<Mesure | null>(null);
  private readonly mesureDuRenvoi = signal<MesureDuRenvoi | null>(null);
  private readonly elargissementDuRenvoi = signal(1);
  private readonly defilementDuCadre = signal(0);
  protected readonly renvoiReduit = signal(false);
  protected readonly renvoiMasque = signal(false);
  protected readonly documentOuvert = signal(false);
  private readonly elargissement = signal(1);
  private readonly elargissementMesure = signal(1);
  private readonly hauteurNaturelle = signal<number | null>(null);
  private readonly debordementDuContenu = signal({ enLargeur: 1 });
  private essaisRestants = ESSAIS_D_ELARGISSEMENT;
  private largeurExigee = 1;
  private readonly echellesEssayees = new Map<number, number>();
  private readonly ecranAffiche = computed(() => this.slide()?.id ?? null);

  protected readonly pieceJointe = computed((): PieceJointeAffichee | null => {
    const pieceJointe = this.slide()?.pieceJointe;
    if (pieceJointe === undefined) {
      return null;
    }
    if ('reservee' in pieceJointe) {
      return this.mode() === 'projection' || this.telechargement() !== null
        ? { libelle: pieceJointe.libelle, fichier: null }
        : null;
    }
    return FICHIER_DE_PIECE_JOINTE.test(pieceJointe.fichier) ? pieceJointe : null;
  });

  private readonly telechargementsParEcran = signal<ReadonlyMap<string, EtatDuTelechargement>>(
    new Map(),
  );

  protected readonly etatDuTelechargement = computed((): EtatDuTelechargement => {
    const ecranId = this.ecranAffiche();
    return (ecranId === null ? undefined : this.telechargementsParEcran().get(ecranId)) ?? 'pret';
  });

  protected readonly limiteDuTelechargement = computed((): string | null => {
    const etat = this.etatDuTelechargement();
    return typeof etat === 'object' ? messageDeLaLimite(etat.limite) : null;
  });

  protected telechargerLaPieceReservee(): void {
    const telecharger = this.telechargement();
    const ecranId = this.ecranAffiche();
    if (telecharger === null || ecranId === null) {
      return;
    }
    const signaler = (etat: EtatDuTelechargement): void => {
      this.telechargementsParEcran.update((etats) => new Map(etats).set(ecranId, etat));
    };
    signaler('en-cours');
    telecharger(ecranId).subscribe({
      next: ({ nom, contenu }) => {
        telechargerFichier(this.document, contenu, nom, contenu.type);
        signaler('pret');
      },
      error: (erreur: unknown) => signaler(attenteDuRefus(erreur) ?? issueDuRefus(erreur)),
    });
  }

  private readonly etapesRevelees = computed(() => {
    const pilotage = this.mode() === 'etudiant' ? undefined : this.direct()?.pilotage;
    return (
      Number(pilotage?.revele === true) +
      (pilotage?.explicationsDevoilees ?? 0) +
      (pilotage?.etayage ?? 0)
    );
  });
  private readonly reveleEnProjection = computed(() => this.etapesRevelees() > 0);

  protected readonly renvoiAffiche = computed(() => {
    const renvoi = this.renvoi();
    return renvoi === null || this.renvoiMasque()
      ? null
      : extraireDuRenvoi(renvoi, this.slide()?.cadrageDuRenvoi);
  });

  protected readonly toileDuRenvoi = computed<Mesure | null>(() => {
    const cadre = this.cadreDuRenvoi();
    if (this.compacte() || cadre === null || cadre.largeur === 0 || cadre.hauteur === 0) {
      return null;
    }
    const echelleMinimale = cadre.largeur / LARGEUR_DE_TOILE;
    const echelleDuCadre = Math.min(
      cadre.hauteur / HAUTEUR_DE_TOILE,
      cadre.largeur / LARGEUR_MINIMALE_DU_RENVOI,
    );
    const echelle = Math.max(echelleMinimale, echelleDuCadre / this.elargissementDuRenvoi());
    return { largeur: cadre.largeur / echelle, hauteur: cadre.hauteur / echelle };
  });

  protected readonly transformationDuRenvoi = computed(() => {
    const cadre = this.cadreDuRenvoi();
    const toile = this.toileDuRenvoi();
    if (cadre === null || toile === null) {
      return null;
    }
    const echelle = cadre.largeur / toile.largeur;
    const hauteur = Math.min(
      toile.hauteur,
      (this.mesureDuRenvoi()?.hauteur ?? toile.hauteur) + MARGES_DE_LA_TOILE_DU_RENVOI,
    );
    const decalageY = (cadre.hauteur - hauteur * echelle) / 2;
    return `translate(0px, ${decalageY}px) scale(${echelle})`;
  });

  protected readonly role = computed<Role>(() =>
    this.mode() === 'etudiant' ? 'etudiant' : 'presentateur',
  );

  protected readonly compacte = computed(() => {
    const cadre = this.cadre();
    return this.mode() === 'etudiant' && cadre !== null && cadre.largeur < LARGEUR_COMPACTE;
  });

  private readonly echelleDeToile = computed(() => {
    const cadre = this.cadre();
    if (cadre === null || this.compacte()) {
      return null;
    }
    return Math.min(cadre.largeur / LARGEUR_DE_TOILE, cadre.hauteur / HAUTEUR_DE_TOILE);
  });

  protected readonly hauteurDeToile = computed(() => {
    const cadre = this.cadre();
    const echelle = this.echelleDeToile();
    if (this.mode() !== 'etudiant' || cadre === null || echelle === null || echelle === 0) {
      return null;
    }
    return Math.max(HAUTEUR_DE_TOILE, cadre.hauteur / echelle);
  });

  protected readonly transformation = computed(() => {
    const cadre = this.cadre();
    const echelle = this.echelleDeToile();
    if (cadre === null || echelle === null) {
      return null;
    }
    const hauteur = this.hauteurDeToile() ?? HAUTEUR_DE_TOILE;
    const decalageX = (cadre.largeur - LARGEUR_DE_TOILE * echelle) / 2;
    const decalageY = this.defilante() ? 0 : (cadre.hauteur - hauteur * echelle) / 2;
    return `translate(${decalageX}px, ${decalageY}px) scale(${echelle})`;
  });

  private readonly reduction = computed(() => {
    const place = this.place();
    const contenu = this.hauteurDuContenu();
    return this.compacte() || place === null || contenu === null
      ? null
      : reductionPourTenir(place, contenu);
  });

  private readonly placeDuContenu = computed(() => {
    const place = this.place();
    const contenu = this.hauteurDuContenu();
    return place === null || contenu === null || contenu === 0 || this.mode() === 'etudiant'
      ? this.reduction()
      : place / contenu;
  });

  private readonly placeNaturelle = computed(() => {
    const place = this.place();
    const contenu = this.hauteurNaturelle();
    return place === null || contenu === null || contenu === 0
      ? Number.POSITIVE_INFINITY
      : place / (contenu * this.elargissementMesure());
  });

  private readonly reductionLisible = computed(() => {
    const echelle = this.echelleDeToile();
    return echelle === null ? ECHELLE_LISIBLE : ECHELLE_LISIBLE / Math.max(1, echelle);
  });

  private readonly plafondDElargissement = computed(() => 1 / this.reductionLisible());

  protected readonly defilante = computed(() => {
    const reduction = this.reduction();
    return this.mode() === 'etudiant' && reduction !== null && reduction < this.reductionLisible();
  });

  protected readonly ajustement = computed(() => {
    const reduction = this.reduction();
    const elargissement = this.elargissement();
    if (reduction === null && elargissement === 1) {
      return null;
    }
    const echelle = this.defilante()
      ? this.reductionLisible()
      : Math.min(1 / elargissement, this.placeDuContenu() ?? 1);
    return `scale(${echelle})`;
  });

  protected readonly etalement = computed(() => {
    const elargissement = this.elargissement();
    return elargissement === 1
      ? null
      : {
          largeur: elargissement * 100,
          hauteur: this.mode() === 'etudiant' ? null : elargissement * 100,
          retrait: (1 - elargissement) * 50,
        };
  });

  protected readonly partDeToile = computed(() =>
    this.mode() === 'etudiant' ? null : this.elargissement(),
  );

  protected readonly suiviDuRenvoi = computed(() => {
    const echelle = this.echelleDeToile();
    const defilement = this.defilementDuCadre();
    if (!this.defilante() || echelle === null || echelle === 0 || defilement === 0) {
      return null;
    }
    return `translateY(${defilement / echelle}px)`;
  });

  constructor() {
    effect(() => {
      this.ecranAffiche();
      this.etapesRevelees();
      untracked(() => {
        this.renvoiReduit.set(false);
        this.documentOuvert.set(false);
        this.elargissementDuRenvoi.set(1);
        this.defilementDuCadre.set(0);
        this.recommencerLesEssais();
      });
    });
    effect(() => {
      const reduction = this.reduction();
      const etudiant = this.mode() === 'etudiant';
      const illisible = etudiant
        ? reduction !== null && reduction < this.reductionLisible()
        : this.reveleEnProjection() && this.placeNaturelle() < ECHELLE_LISIBLE;
      const rogne = this.debordementDuContenu().enLargeur > 1;
      if (this.renvoi() === null || !(illisible || rogne)) {
        return;
      }
      if (etudiant && !untracked(this.renvoiReduit)) {
        this.renvoiReduit.set(true);
      } else if (!etudiant || rogne) {
        this.renvoiMasque.set(true);
      }
    });
    effect(() => {
      const place = this.place();
      const contenu = this.hauteurNaturelle();
      const { enLargeur } = this.debordementDuContenu();
      const sansEtalement =
        (this.renvoiAffiche() !== null && this.mode() === 'etudiant') ||
        Math.abs(this.elargissementMesure() - untracked(this.elargissement)) >
          PRECISION_D_ELARGISSEMENT;
      if (sansEtalement || place === null || contenu === null || contenu === 0) {
        return;
      }
      if (this.mode() === 'etudiant') {
        this.elargirPourLaLargeur(enLargeur, this.plafondDElargissement());
        return;
      }
      this.etalerLeContenu(place / contenu, enLargeur);
    });
    effect(() => {
      const plafond = this.plafondDElargissement();
      if (this.mode() === 'etudiant' && untracked(this.elargissement) > plafond) {
        this.elargissement.set(plafond);
      }
    });
    effect((onCleanup) => {
      const cadre = this.cadreObserve()?.nativeElement;
      if (cadre === undefined || !this.navigateur || !this.defilante() || this.renvoi() === null) {
        return;
      }
      const suivre = (evenement: Event): void => {
        const defileur = evenement.target;
        if (defileur instanceof Element && !defileur.contains(cadre)) {
          return;
        }
        const haut = defileur instanceof Element ? defileur.getBoundingClientRect().top : 0;
        this.defilementDuCadre.set(Math.max(0, haut - cadre.getBoundingClientRect().top));
      };
      this.document.addEventListener('scroll', suivre, { capture: true, passive: true });
      onCleanup(() => {
        this.document.removeEventListener('scroll', suivre, { capture: true });
        this.defilementDuCadre.set(0);
      });
    });
    this.observer(this.cadreObserve, (element) =>
      this.cadre.set({ largeur: element.clientWidth, hauteur: element.clientHeight }),
    );
    this.observer(this.principalObserve, (element) => {
      const style = getComputedStyle(element);
      const marges =
        Number.parseFloat(style.paddingBlockStart) + Number.parseFloat(style.paddingBlockEnd);
      const place = element.clientHeight - marges;
      const connue = untracked(this.place);
      this.place.set(place);
      if (connue !== null && connue !== place && untracked(this.mode) !== 'etudiant') {
        this.recommencerLesEssais();
      }
    });
    this.observer(this.contenuObserve, (element) => this.mesurerLeContenu(element));
    this.observer(this.diapositiveObservee, () => this.remesurerLeContenu());
    this.observer(this.renvoiObserve, (element) =>
      this.cadreDuRenvoi.set({ largeur: element.clientWidth, hauteur: element.clientHeight }),
    );
    this.observer(this.contenuDuRenvoiObserve, (element) =>
      this.mesureDuRenvoi.set({
        largeur: element.offsetWidth,
        hauteur: element.offsetHeight,
        deborde: element.scrollWidth > element.clientWidth + 1 || debordementEnLargeur(element) > 1,
      }),
    );
    effect(() => {
      const toile = this.toileDuRenvoi();
      const mesure = this.mesureDuRenvoi();
      if (
        toile === null ||
        mesure === null ||
        Math.abs(mesure.largeur + MARGES_EN_LIGNE_DE_LA_TOILE_DU_RENVOI - toile.largeur) > 1 ||
        toile.largeur >= LARGEUR_DE_TOILE - 1
      ) {
        return;
      }
      const exces = (mesure.hauteur + MARGES_DE_LA_TOILE_DU_RENVOI) / toile.hauteur;
      if (exces > 1 + PRECISION_D_ELARGISSEMENT || mesure.deborde) {
        const pas = Math.max(PAS_D_ELARGISSEMENT_DU_RENVOI, Math.sqrt(exces));
        this.elargissementDuRenvoi.update((facteur) => facteur * pas);
      }
    });
  }

  private recommencerLesEssais(): void {
    this.renvoiMasque.set(false);
    this.reprendreLesEssais();
  }

  private reprendreLesEssais(): void {
    this.elargissement.set(this.mode() === 'etudiant' ? 1 : ELARGISSEMENT_MINIMAL);
    this.essaisRestants = ESSAIS_D_ELARGISSEMENT;
    this.largeurExigee = 1;
    this.echellesEssayees.clear();
    this.hauteurDuContenu.set(null);
    this.hauteurNaturelle.set(null);
    afterNextRender(() => this.remesurerLeContenu(), { injector: this.injecteur });
  }

  private remesurerApresLeRendu(): void {
    afterNextRender(() => queueMicrotask(() => this.remesurerLeContenu()), {
      injector: this.injecteur,
    });
  }

  private mesurerLeContenu(contenu: HTMLElement): void {
    const diapositive = contenu.firstElementChild;
    this.elargissementMesure.set(Number.parseFloat(contenu.style.inlineSize || '100') / 100);
    this.hauteurDuContenu.set(contenu.offsetHeight);
    this.debordementDuContenu.set({
      enLargeur: untracked(this.compacte) ? 1 : debordementEnLargeur(contenu),
    });
    this.hauteurNaturelle.set(
      diapositive instanceof HTMLElement ? diapositive.offsetHeight : contenu.offsetHeight,
    );
  }

  private remesurerLeContenu(): void {
    const contenu = this.contenuObserve()?.nativeElement;
    if (contenu !== undefined) {
      this.mesurerLeContenu(contenu);
    }
  }

  private etalerLeContenu(parLaHauteur: number, enLargeur: number): void {
    const elargissement = untracked(this.elargissement);
    const rogne = enLargeur > 1;
    if (rogne && elargissement < 1) {
      this.echellesEssayees.set(elargissement, Number.NEGATIVE_INFINITY);
      this.essayer(1);
      return;
    }
    if (rogne) {
      this.largeurExigee = Math.max(
        this.largeurExigee,
        elargissement * enLargeur + GAIN_D_ELARGISSEMENT_UTILE,
      );
    }
    const remplissage = 1 / (elargissement * parLaHauteur);
    if (
      elargissement > 1 &&
      this.largeurExigee === 1 &&
      remplissage < REMPLISSAGE_MINIMAL &&
      this.essaisRestants > 0
    ) {
      this.echellesEssayees.clear();
      this.essayer(1);
      return;
    }
    this.echellesEssayees.set(
      elargissement,
      rogne ? Number.NEGATIVE_INFINITY : Math.min(1 / elargissement, parLaHauteur),
    );
    const equilibre = arrondi(Math.sqrt(elargissement / parLaHauteur));
    const vise = bornerEntre(
      rogne || this.largeurExigee > 1 ? Math.max(equilibre, this.largeurExigee) : equilibre,
      ELARGISSEMENT_MINIMAL,
      ELARGISSEMENT_MAXIMAL,
    );
    if (!this.dejaEssaye(vise) && this.essaisRestants > 0) {
      this.essayer(vise);
      return;
    }
    this.affinerOuConclure(elargissement);
  }

  private affinerOuConclure(elargissement: number): void {
    const [meilleur, echelle] = [...this.echellesEssayees].reduce<readonly [number, number]>(
      (retenu, essai) => (essai[1] > retenu[1] ? essai : retenu),
      [elargissement, Number.NEGATIVE_INFINITY],
    );
    const revele = untracked(this.reveleEnProjection);
    const echelleExigee = revele ? ECHELLE_A_AMELIORER : ECHELLE_MINIMALE_AVEC_RENVOI;
    const renvoiDeTrop = echelle < echelleExigee && untracked(this.renvoiAffiche) !== null;
    const voisin = PAS_D_AFFINAGE.map((pas) => arrondi(meilleur - pas)).find(
      (essai) => essai >= ELARGISSEMENT_MINIMAL && !this.dejaEssaye(essai),
    );
    const aAffiner =
      echelle < ECHELLE_A_AMELIORER && this.largeurExigee === 1 && this.essaisRestants > 0;
    if (voisin !== undefined && aAffiner && !(revele && renvoiDeTrop)) {
      this.essayer(voisin);
      return;
    }
    if (renvoiDeTrop) {
      this.renvoiMasque.set(true);
      this.reprendreLesEssais();
      return;
    }
    this.elargissement.set(meilleur);
  }

  private dejaEssaye(elargissement: number): boolean {
    return [...this.echellesEssayees.keys()].some(
      (essai) => Math.abs(essai - elargissement) <= ECART_ENTRE_ESSAIS,
    );
  }

  private elargirPourLaLargeur(enLargeur: number, plafond: number): void {
    const elargissement = untracked(this.elargissement);
    if (enLargeur > 1 && elargissement < plafond) {
      this.elargissement.set(
        Math.min(plafond, elargissement * enLargeur + GAIN_D_ELARGISSEMENT_UTILE),
      );
    }
  }

  private essayer(elargissement: number): void {
    this.essaisRestants -= 1;
    this.elargissement.set(elargissement);
    this.remesurerApresLeRendu();
  }

  private observer(
    cible: () => ElementRef<HTMLElement> | undefined,
    mesurer: (element: HTMLElement) => void,
  ): void {
    effect((onCleanup) => {
      const element = cible()?.nativeElement;
      if (element === undefined || !this.navigateur || typeof ResizeObserver === 'undefined') {
        return;
      }
      const observateur = new ResizeObserver(() => mesurer(element));
      observateur.observe(element);
      onCleanup(() => observateur.disconnect());
    });
  }
}
