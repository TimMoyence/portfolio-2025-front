import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DansLaVueDirective } from '../../../../../shared/directives/dans-la-vue.directive';
import { DateDuSitePipe } from '../../../../../shared/pipes/date-du-site.pipe';
import {
  choixEnClair,
  intervalleEnClair,
  issueDeLHypothese,
  hypotheseARefaire,
  reponseEnClair,
} from '../issue-d-une-hypothese';
import { BarresDuSchemaPipe } from '../schema/barres-du-schema.pipe';
import { SchemaComponent } from '../schema/schema.component';
import type {
  DecisionDuLecteur,
  EffetMesure,
  Hypothese,
  NatureDuReleve,
  Passage,
  Reponse,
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

const ESSAIS = 2;

const CURSEUR_INTACT = $localize`:@@hypothese.curseurIntact:Déplacez le curseur avant de valider.`;
const SANS_CHOIX = $localize`:@@hypothese.sansChoix:Choisissez une réponse avant de valider.`;
const CADRANS_INCOMPLETS = $localize`:@@hypothese.cadransIncomplets:Répondez aux deux questions avant de valider.`;

@Component({
  selector: 'app-hypothese',
  standalone: true,
  imports: [BarresDuSchemaPipe, DansLaVueDirective, DateDuSitePipe, SchemaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hypothese.component.html',
  styleUrl: './hypothese.component.scss',
})
export class HypotheseComponent {
  readonly hypothese = input.required<Hypothese>();
  readonly decision = input<DecisionDuLecteur>();
  readonly refaire = input(false);
  readonly revue = input(false);
  readonly passage = input<Passage>();

  readonly pose = output<Reponse>();
  readonly essaie = output<Reponse>();
  readonly decide = output<DecisionDuLecteur>();

  private readonly injecteur = inject(Injector);
  private readonly titre = viewChild<ElementRef<HTMLElement>>('titre');
  private readonly champ = viewChild<ElementRef<HTMLInputElement>>('champ');
  private readonly formulaire = viewChild<ElementRef<HTMLFormElement>>('formulaire');

  protected readonly refus = signal('');
  private readonly essaisALaReprise = signal(0);
  private readonly essais = computed(() => this.passage()?.essais ?? []);
  protected readonly dernierEssai = computed(() => this.essais().length % ESSAIS === 0);
  protected readonly reponse = computed<Reponse | null>(() => {
    if (!this.refaire()) {
      return this.passage()?.reponse ?? null;
    }
    const essais = this.essais();
    return essais.length === this.essaisALaReprise() ? null : (essais.at(-1) ?? null);
  });
  protected readonly valeur = linkedSignal<number | null>(() =>
    this.curseur() ? (this.reponse()?.[0] ?? null) : null,
  );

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
      reponse: choixEnClair(hypothese, reponse),
      bonneReponse: RELEVES.reponse(juste),
      releve: RELEVES[hypothese.montre ?? 'mesure'](juste),
      tolerance: accepte === juste ? '' : accepte,
      effet: EFFETS[hypothese.effet],
    };
  });

  constructor() {
    effect(() => this.montrerLaReponse());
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
    (this.refaire() ? this.essaie : this.pose).emit(reponse);
    afterNextRender(() => this.titre()?.nativeElement.focus(), { injector: this.injecteur });
  }

  protected reessayer(formulaire: HTMLFormElement): void {
    formulaire.reset();
    this.essaisALaReprise.set(this.essais().length);
    afterNextRender(() => formulaire.querySelector('input')?.focus(), {
      injector: this.injecteur,
    });
  }

  private montrerLaReponse(): void {
    const champs = this.formulaire()?.nativeElement.elements;
    this.reponse()?.forEach((choix, rang) => {
      const champ = champs?.namedItem(this.nomDuChamp(rang));
      if (champ instanceof RadioNodeList || champ instanceof HTMLInputElement) {
        champ.value = String(choix);
      }
    });
  }

  private refusDeLaSaisie(): string {
    if (this.curseur()) {
      return CURSEUR_INTACT;
    }
    return this.questions().length > 1 ? CADRANS_INCOMPLETS : SANS_CHOIX;
  }

  private lire(formulaire: HTMLFormElement): Reponse | null {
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
