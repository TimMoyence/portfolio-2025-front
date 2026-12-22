import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DansLaVueDirective } from '../../../../../shared/directives/dans-la-vue.directive';
import { DateDuSitePipe } from '../../../../../shared/pipes/date-du-site.pipe';
import { intervalleEnClair, issueDuPari, pariARefaire, reponseEnClair } from '../issue-d-un-pari';
import type { DecisionDuLecteur, EffetMesure, IssueDUnPari, Pari } from '../pari.model';

const EFFETS: Readonly<Record<EffetMesure, string>> = {
  aide: $localize`:@@pari.effet.aide:Ça aide`,
  'sans-effet': $localize`:@@pari.effet.sans-effet:Ça ne change rien`,
  dessert: $localize`:@@pari.effet.dessert:Ça nuit`,
  depend: $localize`:@@pari.effet.depend:Ça dépend`,
};

const SANS_CHOIX = $localize`:@@pari.sansChoix:Choisissez une réponse avant de parier.`;
const CADRANS_INCOMPLETS = $localize`:@@pari.cadransIncomplets:Répondez aux deux questions avant de parier.`;
const REFAIRE_SANS_REPONSE = $localize`:@@pari.refaire.sansReponse:Donnez votre réponse avant de valider.`;

@Component({
  selector: 'app-pari',
  standalone: true,
  imports: [DansLaVueDirective, DateDuSitePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pari.component.html',
  styleUrl: './pari.component.scss',
})
export class PariComponent {
  readonly pari = input.required<Pari>();
  readonly decision = input<DecisionDuLecteur>();
  readonly refaire = input(false);

  readonly pose = output<IssueDUnPari>();
  readonly decide = output<DecisionDuLecteur>();

  private readonly injecteur = inject(Injector);
  private readonly titre = viewChild<ElementRef<HTMLElement>>('titre');
  private readonly champ = viewChild<ElementRef<HTMLInputElement>>('champ');

  protected readonly valeur = signal<number | null>(null);
  protected readonly refus = signal('');
  private readonly reponse = signal<readonly number[] | null>(null);

  protected readonly aRefaire = computed(() => pariARefaire(this.pari()));

  protected readonly questions = computed(() => {
    const pari = this.pari();
    return pari.forme === 'curseur' ? [] : pari.questions;
  });

  protected readonly curseur = computed(() => {
    const pari = this.pari();
    return pari.forme === 'curseur' ? pari.curseur : null;
  });

  protected readonly resultat = computed(() => {
    const reponse = this.reponse();
    if (reponse === null) {
      return null;
    }
    const pari = this.pari();
    const curseur = this.curseur();
    return {
      issue: issueDuPari(pari, reponse),
      reponse: reponseEnClair(pari, reponse),
      mesure: curseur
        ? intervalleEnClair(curseur.mesure, curseur.unite)
        : reponseEnClair(
            pari,
            this.questions().map(({ juste }) => juste),
          ),
      accepte: curseur ? intervalleEnClair(curseur.accepte, curseur.unite) : '',
      effet: EFFETS[pari.effet],
    };
  });

  constructor() {
    afterNextRender({ read: () => this.reprendreLeCurseurDejaDeplace() });
  }

  protected nomDuChamp(rang: number): string {
    return `${this.refaire() ? 'refaire' : 'pari'}-${this.pari().pratique}-${rang}`;
  }

  protected enClair(valeur: number): string {
    return intervalleEnClair({ min: valeur, max: valeur }, this.curseur()?.unite ?? '');
  }

  protected parier(formulaire: HTMLFormElement): void {
    if (this.reponse() !== null) {
      return;
    }
    const reponse = this.lire(formulaire);
    if (reponse === null) {
      this.refus.set(this.refusDeLaSaisie());
      return;
    }
    this.refus.set('');
    this.reponse.set(reponse);
    this.pose.emit(issueDuPari(this.pari(), reponse));
    afterNextRender(() => this.titre()?.nativeElement.focus(), { injector: this.injecteur });
  }

  private refusDeLaSaisie(): string {
    if (this.refaire()) {
      return REFAIRE_SANS_REPONSE;
    }
    return this.questions().length > 1 ? CADRANS_INCOMPLETS : SANS_CHOIX;
  }

  private lire(formulaire: HTMLFormElement): readonly number[] | null {
    const saisie = new FormData(formulaire);
    const curseur = this.curseur();
    if (curseur) {
      const valeur = Number(saisie.get(this.nomDuChamp(0)));
      return this.valeur() === null && valeur === curseur.depart ? null : [valeur];
    }
    const choix = this.questions().map((_, rang) => saisie.get(this.nomDuChamp(rang)));
    return choix.includes(null) ? null : choix.map(Number);
  }

  private reprendreLeCurseurDejaDeplace(): void {
    const valeur = this.champ()?.nativeElement.valueAsNumber;
    if (valeur !== undefined && valeur !== this.curseur()?.depart) {
      this.valeur.set(valeur);
    }
  }
}
