import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  input,
  NgZone,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { prefereMouvementReduit } from '../../../../../cours/runtime/core/ecran/mouvement';
import { ambianceDuLieu } from '../../../../shared/components/cadre/lieu/ambiances';
import { RecitDuLieu } from '../../../../shared/components/cadre/lieu/recit-du-lieu';
import {
  RONDE,
  type VueDeLaRonde,
} from '../../../../shared/components/cadre/lieu/scene/contrat-de-la-scene';
import { apercuDe, cheminDeLaFiche, realisationsAutourDe } from '../../realisations.data';

const RANG_DU_SUIVANT = 2;

@Component({
  selector: 'app-ronde-des-projets',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './ronde-des-projets.component.html',
  styleUrl: './ronde-des-projets.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RondeDesProjetsComponent {
  readonly slug = input.required<string>();

  readonly revenir = output();

  protected readonly projets = computed(() =>
    realisationsAutourDe(this.slug()).map((realisation, rang) => {
      const { slug, titre } = realisation;
      return {
        slug,
        titre,
        lien: `/${cheminDeLaFiche(slug)}`,
        image: apercuDe(realisation),
        ouverte: slug === this.slug(),
        annonce:
          rang === RANG_DU_SUIVANT
            ? $localize`:Lien vers la fiche suivante, avec son nom@@rondeProjetSuivant:Projet suivant, ${titre}:titre:`
            : null,
      };
    }),
  );

  private readonly recit = inject(RecitDuLieu);

  protected readonly enScene = computed(() => this.recit.etat() === 'prete');

  protected readonly animee = signal(false);

  protected readonly proche = signal(false);

  protected readonly milieu = signal(RANG_DU_SUIVANT);

  private readonly vise = signal<number | null>(null);

  protected readonly rang = computed(() => this.vise() ?? this.milieu());

  private readonly section = viewChild.required<ElementRef<HTMLElement>>('section');

  private readonly file = viewChild.required<ElementRef<HTMLElement>>('file');

  private readonly liens = viewChildren<ElementRef<HTMLElement>>('lien');

  private readonly cadres = viewChildren<ElementRef<HTMLElement>>('cadre');

  constructor() {
    const destruction = inject(DestroyRef);
    const zone = inject(NgZone);
    afterNextRender(() => {
      this.centrer(RANG_DU_SUIVANT, 'instant');
      this.animee.set(true);
      const fin = new AbortController();
      destruction.onDestroy(() => fin.abort());
      zone.runOutsideAngular(() => this.suivreLaFile(fin.signal));
    });
  }

  protected avancer(pas: 1 | -1): void {
    const rang = this.rang() + pas;
    if (rang < 0 || rang >= this.projets().length) return;
    this.viser(rang);
  }

  protected centrerAuClavier({ target }: FocusEvent, rang: number): void {
    if (!(target as HTMLElement).matches(':focus-visible')) return;
    this.viser(rang);
  }

  protected choisir(clic: MouseEvent, ouverte: boolean): void {
    if (!ouverte || [clic.altKey, clic.ctrlKey, clic.metaKey, clic.shiftKey].includes(true)) return;
    clic.preventDefault();
    this.revenir.emit();
  }

  private viser(rang: number): void {
    this.vise.set(Math.abs(this.ecartAuMilieu(rang)) < 1 ? null : rang);
    this.centrer(rang);
  }

  private centrer(
    rang: number,
    behavior: ScrollBehavior = prefereMouvementReduit() ? 'instant' : 'smooth',
  ): void {
    const file = this.file().nativeElement;
    file.scrollTo({ left: file.scrollLeft + this.ecartAuMilieu(rang), behavior });
  }

  private ecartAuMilieu(rang: number): number {
    const file = this.file().nativeElement.getBoundingClientRect();
    const lien = this.liens()[rang].nativeElement.getBoundingClientRect();
    return (lien.left + lien.right - file.left - file.right) / 2;
  }

  private suivreLaFile(signal: AbortSignal): void {
    const file = this.file().nativeElement;
    const reprendreLaMain = (): void => this.vise.set(null);
    file.addEventListener('scroll', () => this.lireLeMilieu(), { passive: true, signal });
    file.addEventListener('pointerdown', reprendreLaMain, { passive: true, signal });
    file.addEventListener('wheel', reprendreLaMain, { passive: true, signal });
    const recentrer = new ResizeObserver(() => this.centrer(this.rang(), 'instant'));
    recentrer.observe(file);
    const approche = new IntersectionObserver(
      ([{ isIntersecting }]) => isIntersecting && this.proche.set(true),
      { rootMargin: '50% 0px' },
    );
    approche.observe(this.section().nativeElement);

    signal.addEventListener('abort', () => {
      recentrer.disconnect();
      approche.disconnect();
    });
    this.recit.raconter(
      { vue: () => this.vue(), masque: () => scrollY >= innerHeight && !this.aLEcran() },
      signal,
    );
  }

  private lireLeMilieu(): void {
    const ecarts = this.liens().map((_, rang) => Math.abs(this.ecartAuMilieu(rang)));
    const milieu = ecarts.indexOf(Math.min(...ecarts));
    this.milieu.set(milieu);
    if (milieu === this.vise()) this.vise.set(null);
    this.recit.scene()?.reveiller();
  }

  private aLEcran(): boolean {
    const { top, bottom } = this.section().nativeElement.getBoundingClientRect();
    return top < innerHeight && bottom > 0;
  }

  private vue(): VueDeLaRonde | null {
    if (!this.aLEcran()) return null;
    const projets = this.projets();
    return {
      page: RONDE,
      fiche: this.slug(),
      lueur: ambianceDuLieu(this.slug()),
      places: this.cadres().map(({ nativeElement }, rang) => {
        const { left, width, height, bottom } = nativeElement.getBoundingClientRect();
        return {
          cle: projets[rang].slug,
          milieu: left + width / 2,
          bas: bottom,
          largeur: width,
          hauteur: height,
        };
      }),
    };
  }
}
