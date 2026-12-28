import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface Barre {
  readonly nom: string;
  readonly valeur: string;
  readonly debut: number;
  readonly fin: number;
  readonly zero?: number;
}

@Component({
  selector: 'app-schema',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="schema">
      @for (barre of barres(); track barre.nom) {
        <li>
          <span class="schema__nom">{{ barre.nom }}</span
          >&ngsp;
          <span class="schema__valeur">{{ barre.valeur }}</span>
          <span class="schema__rail" aria-hidden="true">
            <span
              class="schema__barre"
              [style.left.%]="barre.debut"
              [style.width.%]="barre.fin - barre.debut"
            ></span>
            @if (barre.zero !== undefined) {
              <span class="schema__zero" [style.left.%]="barre.zero"></span>
            }
          </span>
        </li>
      }
    </ul>
  `,
  styleUrl: './schema.component.scss',
})
export class SchemaComponent {
  readonly barres = input.required<readonly Barre[]>();
}
