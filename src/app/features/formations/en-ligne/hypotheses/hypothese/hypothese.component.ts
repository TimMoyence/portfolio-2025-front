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
import {
  intervalleEnClair,
  issueDeLHypothese,
  hypotheseARefaire,
  reponseEnClair,
} from '../issue-d-une-hypothese';
import type {
  DecisionDuLecteur,
  EffetMesure,
  IssueDUneHypothese,
  Hypothese,
  NatureDuReleve,
} from '../hypothese.model';

const EFFETS: Readonly<Record<EffetMesure, string>> = {
  aide: $localize`:@@hypothese.effet.aide:Ça aide`,
  'sans-effet': $localize`:@@hypothese.effet.sans-effet:Ça ne change rien`,
  dessert: $localize`:@@hypothese.effet.dessert:Ça nuit`,
  depend: $localize`:@@hypothese.effet.depend:Ça dépend`,
};

const RELEVES: Readonly<Record<NatureDuReleve, (valeur: string) => string>> = {
  mesure: (valeur) => $localize`:@@hypothese.mesure:La mesure\u00a0: ${valeur}:valeur:`,
  pratique: (valeur) => $localize`:@@hypothese.pratique:La bonne pratique\u00a0: ${valeur}:valeur:`,
  reponse: (valeur) => $localize`:@@hypothese.reponse:La bonne réponse\u00a0: ${valeur}:valeur:`,
};

const CURSEUR_INTACT = $localize`:@@hypothese.curseurIntact:Déplacez le curseur avant de valider.`;
const SANS_CHOIX = $localize`:@@hypothese.sansChoix:Choisissez une réponse avant de valider.`;
const CADRANS_INCOMPLETS = $localize`:@@hypothese.cadransIncomplets:Répondez aux deux questions avant de valider.`;

@Component({
  selector: 'app-hypothese',
  standalone: true,
  imports: [DansLaVueDirective, DateDuSitePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hypothese.component.html',
  styleUrl: './hypothese.component.scss',
})
export class HypotheseComponent {
  readonly hypothese = input.required<Hypothese>();
  readonly decision = input<DecisionDuLecteur>();
  readonly refaire = input(false);

  readonly pose = output<IssueDUneHypothese>();
  readonly decide = output<DecisionDuLecteur>();

  private readonly injecteur = inject(Injector);
  private readonly titre = viewChild<ElementRef<HTMLElement>>('titre');
  private readonly champ = viewChild<ElementRef<HTMLInputElement>>('champ');

  protected readonly valeur = signal<number | null>(null);
  protected readonly refus = signal('');
  private readonly reponse = signal<readonly number[] | null>(null);

  protected readonly aRefaire = computed(() => hypotheseARefaire(this.hypothese()));

  protected readonly questions = computed(() => {
    const hypothese = this.hypothese();
    return hypothese.forme === 'curseur' ? [] : hypothese.questions;
  });

  protected readonly curseur = computed(() => {
    const hypothese = this.hypothese();
    return hypothese.forme === 'curseur' ? hypothese.curseur : null;
  });

  protected readonly resultat = computed(() => {
    const reponse = this.reponse();
    if (reponse === null) {
      return null;
    }
    const hypothese = this.hypothese();
    const curseur = this.curseur();
    const juste = curseur
      ? intervalleEnClair(curseur.mesure, curseur.unite)
      : reponseEnClair(
          hypothese,
          this.questions().map((question) => question.juste),
        );
    const accepte = curseur ? intervalleEnClair(curseur.accepte, curseur.unite) : juste;
    return {
      issue: issueDeLHypothese(hypothese, reponse),
      reponse: reponseEnClair(hypothese, reponse),
      releve: RELEVES[hypothese.montre ?? 'mesure'](juste),
      tolerance: accepte === juste ? '' : accepte,
      effet: EFFETS[hypothese.effet],
    };
  });

  constructor() {
    afterNextRender({ read: () => this.reprendreLeCurseurDejaDeplace() });
  }

  protected nomDuChamp(rang: number): string {
    return `${this.refaire() ? 'refaire' : 'hypothese'}-${this.hypothese().pratique}-${rang}`;
  }

  protected enClair(valeur: number): string {
    return intervalleEnClair({ min: valeur, max: valeur }, this.curseur()?.unite ?? '');
  }

  protected valider(formulaire: HTMLFormElement): void {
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
    this.pose.emit(issueDeLHypothese(this.hypothese(), reponse));
    afterNextRender(() => this.titre()?.nativeElement.focus(), { injector: this.injecteur });
  }

  private refusDeLaSaisie(): string {
    if (this.curseur()) {
      return CURSEUR_INTACT;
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
