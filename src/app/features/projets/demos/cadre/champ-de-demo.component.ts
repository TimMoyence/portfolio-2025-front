import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'app-champ-de-demo',
  standalone: true,
  template: `
    <label class="demo-champ">
      <span>{{ libelle() }}</span>
      <input
        #champ
        autocomplete="off"
        [type]="mode() === 'date' ? 'date' : 'text'"
        [attr.inputmode]="mode() === 'date' ? null : mode()"
        [attr.value]="valeur()"
        [attr.aria-invalid]="refuse() || null"
        [attr.aria-describedby]="refuse() ? 'demo-resultat' : null"
        (input)="valeur.set(champ.value)"
      />
    </label>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChampDeDemoComponent {
  readonly libelle = input.required<string>();
  readonly mode = input<'numeric' | 'decimal' | 'date'>('numeric');
  readonly refuse = input(false);
  readonly valeur = model.required<string>();
}
