import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  Injector,
  LOCALE_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { prefereMouvementReduit } from '../../../../cours/runtime/core/ecran/mouvement';
import { dateDuSite } from '../../../shared/pipes/date-du-site.pipe';
import { PressePapiersService } from '../../../shared/services/presse-papiers.service';
import { telechargerFichier } from '../../../shared/utils/telechargement.utils';
import { ETOILES, HAUTEUR_DU_CIEL, LARGEUR_DU_CIEL, cadreDe, traitsDe } from './etoiles';
import { peindreLaConstellation } from './image-de-constellation';
import {
  type ConstellationDuVisiteur,
  POINTS_AU_PLUS,
  ecrireLeLien,
  etoilesManquantes,
  limiterLeNom,
  lireLeLien,
  nomPropre,
} from './lien-de-constellation';

interface ConstellationPlacee extends ConstellationDuVisiteur {
  readonly mention: string;
}

const TRACE_D_INVITATION = [26, 36, 29, 26, 12, 29];

type Etape = 'dessiner' | 'mienne' | 'partagee' | 'illisible';

const ETOILES_A_RELIER = [
  '',
  $localize`:@@maConstellationUneDePlus:Reliez une étoile de plus pour former une constellation.`,
  $localize`:@@maConstellationDeuxDePlus:Reliez deux étoiles de plus pour former une constellation.`,
  $localize`:@@maConstellationTrois:Reliez trois étoiles pour former une constellation.`,
];

@Component({
  selector: 'app-ma-constellation',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './ma-constellation.component.html',
  styleUrl: './ma-constellation.component.scss',
  providers: [PressePapiersService],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaConstellationComponent {
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly pressePapiers = inject(PressePapiersService);
  private readonly fragment = toSignal(inject(ActivatedRoute).fragment);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  private readonly titre = viewChild<ElementRef<HTMLElement>>('titre');
  private readonly place = viewChild<ElementRef<HTMLElement>>('place');
  private readonly lanceur = viewChild.required<ElementRef<HTMLElement>>('lanceur');
  private readonly langue = inject(LOCALE_ID);

  protected readonly cadre = `0 0 ${LARGEUR_DU_CIEL} ${HAUTEUR_DU_CIEL}`;
  protected readonly etape = signal<Etape | undefined>(undefined);
  protected readonly message = signal('');
  protected readonly nom = signal('');
  protected readonly trace = signal<readonly number[]>([]);
  protected readonly mention = signal('');
  protected readonly placee = signal<ConstellationPlacee | undefined>(undefined);

  protected readonly dessinDansLeCiel = computed(() => {
    const trace = this.placee()?.trace ?? TRACE_D_INVITATION;
    return {
      cadre: cadreDe(trace),
      traits: traitsDe(trace),
      etoiles: [...new Set(trace)].map((numero) => ETOILES[numero]),
    };
  });

  protected readonly finie = computed(
    () => this.etape() === 'mienne' || this.etape() === 'partagee',
  );
  protected readonly traits = computed(() => traitsDe(this.trace()));
  protected readonly etoiles = computed(() =>
    ETOILES.map(([x, y, rayon], numero) => ({
      numero,
      x,
      y,
      rayon,
      gauche: (100 * x) / LARGEUR_DU_CIEL,
      haut: (100 * y) / HAUTEUR_DU_CIEL,
      reliee: this.trace().includes(numero),
      nom: $localize`:@@maConstellationEtoile:Étoile ${numero}:numero:`,
    })),
  );
  protected readonly nomDuDessin = computed(
    () => $localize`:@@maConstellationDessin:Dessin de la constellation ${this.nom()}:nom:`,
  );
  protected readonly nomDuPartage = computed(
    () => $localize`:@@maConstellationPartagerNom:Partager ${this.placee()?.nom}:nom:`,
  );
  protected readonly lien = computed(() =>
    this.etape() === 'mienne'
      ? new URL(`#${ecrireLeLien(this.constellation())}`, this.document.baseURI).href
      : '',
  );
  protected readonly libelleDeCopie = computed(() =>
    this.pressePapiers.libelle(this.lien(), {
      repos: $localize`:@@maConstellationCopier:Copier le lien`,
      copie: $localize`:@@maConstellationCopie:Lien copié`,
    }),
  );

  private readonly constellation = computed<ConstellationDuVisiteur>(() => ({
    nom: this.nom(),
    trace: this.trace(),
  }));

  constructor() {
    effect(() => {
      const recue = lireLeLien(this.fragment());
      if (recue === undefined) untracked(() => this.quitterLeLien());
      else if (recue) this.montrer('partagee', recue);
      else
        this.montrer(
          'illisible',
          undefined,
          $localize`:@@maConstellationIllisible:Ce lien ne contient pas de constellation lisible.`,
        );
    });
  }

  protected dessiner(): void {
    this.montrer('dessiner');
  }

  protected partager(placee: ConstellationPlacee): void {
    this.mention.set(placee.mention);
    this.montrer('mienne', placee);
  }

  protected ajouter(numero: number): void {
    const trace = this.trace();
    if (trace.at(-1) === numero) return;
    if (trace.length === POINTS_AU_PLUS) {
      this.message.set(
        $localize`:@@maConstellationComplete:Votre tracé est complet\u00a0: donnez-lui un nom.`,
      );
      return;
    }
    this.message.set('');
    this.trace.set([...trace, numero]);
  }

  protected retirer(): void {
    this.message.set('');
    this.trace.update((trace) => trace.slice(0, -1));
  }

  protected nommer(champ: HTMLInputElement): void {
    const nom = limiterLeNom(champ.value);
    if (nom !== champ.value) champ.value = nom;
    this.nom.set(nom);
  }

  protected creer(evenement: Event, champ: HTMLInputElement): void {
    evenement.preventDefault();
    const manquantes = etoilesManquantes(this.trace());
    const nom = nomPropre(this.nom());
    if (manquantes > 0) this.message.set(ETOILES_A_RELIER[manquantes]);
    else if (nom) {
      const jour = dateDuSite(new Date().toISOString(), this.langue);
      this.mention.set($localize`:@@maConstellationTraceeLe:Tracée le ${jour}:jour:`);
      this.montrer('mienne', { nom, trace: this.trace() });
    } else {
      this.message.set($localize`:@@maConstellationSansNom:Donnez un nom à votre constellation.`);
      champ.focus();
    }
  }

  protected copier(): void {
    this.pressePapiers.copier(this.lien());
  }

  protected async telecharger(): Promise<void> {
    const image = await peindreLaConstellation(
      this.fenetre().nativeElement,
      this.constellation(),
      this.etape() === 'mienne' ? this.mention() : '',
    );
    if (image) telechargerFichier(this.document, image, 'constellation.png', image.type);
  }

  protected oublier(): void {
    if (this.etape() === 'mienne') this.placer(this.constellation());
    this.etape.set(undefined);
  }

  private placer(constellation: ConstellationDuVisiteur): void {
    this.placee.set({ ...constellation, mention: this.mention() });
    afterNextRender(() => this.rejoindreSaPlace(), { injector: this.injector });
  }

  private rejoindreSaPlace(): void {
    const place = this.place()?.nativeElement;
    if (!place) return;
    place.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    this.lanceur().nativeElement.focus({ preventScroll: true });
    if (prefereMouvementReduit()) return;
    const { left, top, width, height } = place.getBoundingClientRect();
    const dx = innerWidth / 2 - left - width / 2;
    const dy = innerHeight / 2 - top - height / 2;
    const echelle = Math.min(3, (0.9 * innerWidth) / width);
    place.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${echelle})`, opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 1600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }

  private quitterLeLien(): void {
    const etape = this.etape();
    if (etape === 'partagee' || etape === 'illisible') this.fenetre().nativeElement.close();
  }

  private montrer(
    etape: Etape,
    { nom, trace }: ConstellationDuVisiteur = { nom: '', trace: [] },
    message = '',
  ): void {
    this.etape.set(etape);
    this.nom.set(nom);
    this.trace.set(trace);
    this.message.set(message);
    afterNextRender(
      () => {
        const fenetre = this.fenetre().nativeElement;
        if (!fenetre.open) fenetre.showModal();
        this.titre()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }
}
