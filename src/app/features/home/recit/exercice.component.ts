import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecitDuLieu } from '../../../shared/components/cadre/lieu/recit-du-lieu';
import { DUEL_DE_CONSIGNES } from '../../../shared/components/cadre/lieu/duel-de-consignes';
import { TITRES } from '../../formations/en-ligne/contenus/titres';

const FORMATION = 'automatiser-avec-ia';

const BONNE_CONSIGNE = 1;

@Component({
  selector: 'app-exercice',
  standalone: true,
  imports: [RouterLink],
  template: `
    <h2 i18n="@@homeExerciceTitre">J’enseigne aussi. Essayez.</h2>
    <p i18n="@@homeExerciceQuestion">
      Une IA trie vos factures. Laquelle de ces deux règles pourrez-vous contrôler d’un coup
      d’œil&nbsp;?
    </p>
    <ol [class.sr-only]="dessinees()">
      @for (consigne of consignes; track consigne.rang) {
        <li>{{ consigne.consigne }}</li>
      }
    </ol>
    @if (choix() === null) {
      <div class="choix">
        @for (libelle of choixPossibles; track libelle) {
          <button type="button" (click)="repondre($index)">{{ libelle }}</button>
        }
      </div>
    }
    <div role="status">
      @if (choix() !== null) {
        <p>
          <strong>{{ verdict() }}</strong>
          &ngsp;<ng-container i18n="@@homeExerciceExplication"
            >Écrivez une règle que vous pourriez appliquer vous-même, sans demander à l’IA ce
            qu’elle a compris.</ng-container
          >
        </p>
        <a class="lien" [routerLink]="formation">{{ nomDeLaFormation }}</a>
      }
    </div>
  `,
  styleUrl: './exercice.component.scss',
  host: { 'data-testid': 'exercice' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExerciceComponent {
  private readonly recit = inject(RecitDuLieu);

  protected readonly consignes = DUEL_DE_CONSIGNES;

  protected readonly choixPossibles = [
    ...DUEL_DE_CONSIGNES.map(({ rang }) => rang),
    $localize`:@@homeExerciceEgalite:Autant l’une que l’autre`,
  ];

  protected readonly formation = `/formations/${FORMATION}`;

  protected readonly nomDeLaFormation = TITRES[FORMATION];

  protected readonly choix = signal<number | null>(null);

  protected readonly dessinees = computed(() => this.recit.etat() === 'prete');

  protected readonly verdict = computed(() =>
    this.choix() === BONNE_CONSIGNE
      ? $localize`:@@homeExerciceJuste:Oui, la seconde.`
      : $localize`:@@homeExerciceReponse:La seconde.`,
  );

  constructor() {
    effect(() => this.recit.scene()?.choisirLaConsigne(this.choix()));
    inject(DestroyRef).onDestroy(() => this.recit.scene()?.choisirLaConsigne(null));
  }

  repondre(rang: number): void {
    if (this.choix() !== null) return;
    this.choix.set(rang);
  }
}
