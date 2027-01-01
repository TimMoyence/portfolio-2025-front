import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  NgZone,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { prefereMouvementReduit } from '../../../../../cours/runtime/core/ecran/mouvement';
import { teintesDuLieu } from './ambiances';
import { peutMontrerLaTroisD, TEXTE_A_L_ETROIT } from './appareil/carte-graphique';
import type { LieuOuvert } from './ouvrir-le-lieu';
import { RecitDuLieu } from './recit-du-lieu';

@Component({
  selector: 'app-lieu',
  standalone: true,
  template: `
    @if (toileDressee()) {
      <canvas #toile (webglcontextlost)="passerAPlat()"></canvas>
    }
  `,
  styles: [
    `
      :host {
        position: fixed;
        inset: 0 0 auto;
        height: 100lvh;
        z-index: -1;
        pointer-events: none;
        --nuit: #05080f;
        --eau: 53%;
        background: linear-gradient(
          var(--haut) var(--bas-de-l-entete),
          color-mix(in srgb, var(--milieu) 68%, var(--nuit)) calc(var(--eau) - 20%),
          hsl(from var(--horizon) h s 29%) var(--eau),
          hsl(from var(--horizon) h s 17%) calc(var(--eau) + 1%),
          color-mix(in srgb, var(--milieu) 42%, var(--nuit)) calc(var(--eau) + 20%),
          var(--haut)
        );
      }

      @media (max-aspect-ratio: 17 / 20) {
        :host {
          --eau: 45%;
        }
      }

      :host([hidden]) {
        display: none;
      }

      canvas {
        display: block;
        width: 100%;
        height: 100%;
        opacity: 0;
      }

      :host([data-scene='prete']) canvas {
        opacity: 1;
      }

      @media (prefers-reduced-motion: no-preference) {
        canvas {
          transition: opacity 0.7s;
        }
      }

      @media print {
        :host {
          display: none;
        }
      }
    `,
  ],
  host: {
    'aria-hidden': 'true',
    '[attr.data-scene]': 'etat()',
    '[hidden]': 'lieu() === null',
    '[style.--haut]': 'teintes()[0]',
    '[style.--milieu]': 'teintes()[1]',
    '[style.--horizon]': 'teintes()[2]',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LieuComponent {
  readonly lieu = input.required<string | null>();

  protected readonly teintes = computed(() => teintesDuLieu(this.lieu() ?? ''));

  private readonly recit = inject(RecitDuLieu);

  protected readonly etat = this.recit.etat;

  protected readonly toileDressee = signal(false);

  private readonly toile = viewChild<ElementRef<HTMLCanvasElement>>('toile');

  private readonly zone = inject(NgZone);

  private ouvert: LieuOuvert | null = null;

  private ferme = false;

  constructor() {
    const destruction = inject(DestroyRef);
    destruction.onDestroy(() => {
      this.fermer();
      this.etat.set(null);
    });
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;

    const etroit = matchMedia(TEXTE_A_L_ETROIT);
    let largeur = innerWidth;
    const surveiller = (): void => {
      const enSaisie = document.activeElement?.matches('input, textarea') ?? false;
      const clavierOuvert = enSaisie && innerWidth === largeur;
      largeur = innerWidth;
      if (etroit.matches && !clavierOuvert && this.toileDressee()) this.passerAPlat();
    };
    addEventListener('resize', surveiller);
    destruction.onDestroy(() => removeEventListener('resize', surveiller));

    effect(() => {
      const lieu = this.lieu();
      this.ouvert?.allerA(lieu);
      if (lieu !== null) untracked(() => this.dresserLaToile());
    });
    effect(() => {
      const toile = this.toile()?.nativeElement;
      if (toile) untracked(() => void this.ouvrir(toile));
    });
  }

  protected passerAPlat(): void {
    this.fermer();
    this.toileDressee.set(false);
    this.etat.set('plate');
  }

  private dresserLaToile(): void {
    if (this.etat() !== null || this.toileDressee()) return;
    if (peutMontrerLaTroisD()) this.toileDressee.set(true);
    else this.etat.set('plate');
  }

  private async ouvrir(toile: HTMLCanvasElement): Promise<void> {
    try {
      const { ouvrirLeLieu } = await import('./ouvrir-le-lieu');
      const depart = this.lieu() ?? 'accueil';
      const ouvert = await this.zone.runOutsideAngular(() =>
        ouvrirLeLieu(toile, prefereMouvementReduit(), depart, () => this.recit.enCours),
      );
      if (this.ferme) {
        ouvert.arreter();
        return;
      }
      this.ouvert = ouvert;
      ouvert.allerA(this.lieu());
      this.recit.scene.set(ouvert.scene);
      this.etat.set('prete');
    } catch {
      this.passerAPlat();
    }
  }

  private fermer(): void {
    this.ferme = true;
    this.ouvert?.arreter();
    this.ouvert = null;
    this.recit.scene.set(null);
  }
}
