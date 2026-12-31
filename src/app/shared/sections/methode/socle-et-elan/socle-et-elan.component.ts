import { ChangeDetectionStrategy, Component } from '@angular/core';
import { etapesDeLaMethode } from '../../../offre/socle-et-elan';
import { AsiliMethodComponent } from '../asili-method/asili-method.component';

@Component({
  selector: 'app-socle-et-elan',
  standalone: true,
  imports: [AsiliMethodComponent],
  template: `
    <app-asili-method [steps]="etapes">
      <h2 heading class="h-lg" i18n="@@homePlanTitre">
        Socle &amp; Élan&nbsp;: votre site en ligne, puis plus fort.
      </h2>
    </app-asili-method>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SocleEtElanComponent {
  protected readonly etapes = etapesDeLaMethode();
}
