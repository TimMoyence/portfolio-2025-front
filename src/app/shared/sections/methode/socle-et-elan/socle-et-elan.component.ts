import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { etapesDeLaMethode } from '../../../offre/socle-et-elan';
import { AsiliMethodComponent } from '../asili-method/asili-method.component';

@Component({
  selector: 'app-socle-et-elan',
  standalone: true,
  imports: [AsiliMethodComponent],
  template: `
    <app-asili-method [steps]="etapes()" [enBref]="enBref()" [kicker]="kicker()">
      <h2 heading class="h-lg method-head__title" i18n="@@homePlanTitre">
        Socle &amp; Élan&nbsp;: votre site en ligne, puis plus fort.
      </h2>
    </app-asili-method>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SocleEtElanComponent {
  readonly kicker = input.required<string>();

  readonly enBref = input(false, { transform: booleanAttribute });

  protected readonly etapes = computed(() =>
    this.enBref()
      ? etapesDeLaMethode().map(({ num, title, duree }) => ({ num, title, duree }))
      : etapesDeLaMethode(),
  );
}
