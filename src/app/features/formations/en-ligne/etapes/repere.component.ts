import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type Etape, fragmentDeLEtape, repereDeLEtape } from './etapes';

@Component({
  selector: 'app-repere',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <details #sommaire class="repere">
      <summary>{{ repere() }}</summary>
      <ol>
        @for (etape of etapes(); track $index) {
          <li>
            <a
              [routerLink]="[]"
              [fragment]="fragment($index + 1)"
              queryParamsHandling="preserve"
              [attr.aria-current]="$index + 1 === courante() ? 'step' : null"
              (click)="sommaire.open = false"
              >{{ etape.nom }}</a
            >
          </li>
        }
      </ol>
    </details>
    <span
      class="avancement"
      aria-hidden="true"
      [style.inline-size.%]="(100 * courante()) / etapes().length"
    ></span>
  `,
  styleUrl: './repere.component.scss',
})
export class RepereComponent {
  readonly etapes = input.required<readonly Etape[]>();
  readonly courante = input.required<number>();
  readonly minutes = input.required<number>();

  protected readonly fragment = fragmentDeLEtape;
  protected readonly repere = computed(() =>
    repereDeLEtape(this.etapes(), this.courante(), this.minutes()),
  );
}
