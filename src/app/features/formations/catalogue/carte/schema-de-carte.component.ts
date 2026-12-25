import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { EtapeDeSchema } from './schemas-des-cartes';

@Component({
  selector: 'app-schema-de-carte',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol>
      @for (etape of etapes(); track etape.nom) {
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="etape.trace" /></svg>
          <span>{{ etape.nom }}</span>
        </li>
      }
    </ol>
  `,
  styleUrl: './schema-de-carte.component.scss',
})
export class SchemaDeCarteComponent {
  readonly etapes = input.required<readonly EtapeDeSchema[]>();
}
