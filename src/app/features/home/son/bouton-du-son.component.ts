import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  type OnDestroy,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { jouerLeCiel } from './ciel-sonore';

interface SonDuCiel {
  readonly contexte: AudioContext;
  readonly eteindre: () => void;
}

@Component({
  selector: 'app-bouton-du-son',
  standalone: true,
  template: `
    @if (possible()) {
      <button type="button" [attr.aria-label]="libelle()" (click)="basculer()">
        <span class="onde" [class.active]="son()" aria-hidden="true"
          ><i></i><i></i><i></i><i></i
        ></span>
        <span class="libelle">{{ libelle() }}</span>
      </button>
    }
  `,
  styleUrl: './bouton-du-son.component.scss',
  host: {
    '(document:visibilitychange)': 'suivreLOnglet()',
    '(window:pagehide)': 'quitterLaPage()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoutonDuSonComponent implements OnDestroy {
  private readonly document = inject(DOCUMENT);

  protected readonly possible = signal(false);
  protected readonly son = signal<SonDuCiel | undefined>(undefined);
  protected readonly libelle = computed(() =>
    this.son() ? $localize`:@@sonCouper:Couper le son` : $localize`:@@sonActiver:Activer le son`,
  );

  constructor() {
    afterNextRender(() => this.possible.set('AudioContext' in window));
  }

  ngOnDestroy(): void {
    this.son()?.eteindre();
  }

  protected basculer(): void {
    const son = this.son();
    son?.eteindre();
    this.son.set(son ? undefined : this.allumer());
  }

  protected suivreLOnglet(): void {
    const contexte = this.son()?.contexte;
    void (this.document.hidden ? contexte?.suspend() : contexte?.resume());
  }

  protected quitterLaPage(): void {
    void this.son()?.contexte.close();
    this.son.set(undefined);
  }

  private allumer(): SonDuCiel {
    const contexte = new AudioContext();
    return { contexte, eteindre: jouerLeCiel(contexte) };
  }
}
