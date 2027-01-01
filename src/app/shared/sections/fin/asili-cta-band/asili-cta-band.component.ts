import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface AsiliCtaAction {
  readonly libelle: string;
  readonly lien: string;
}

export interface AsiliCta {
  readonly title: string;
  readonly lead?: string;
  readonly actions: readonly AsiliCtaAction[];
}

@Component({
  selector: 'app-asili-cta-band',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './asili-cta-band.component.html',
  styleUrls: ['./asili-cta-band.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsiliCtaBandComponent {
  readonly contenu = input.required<AsiliCta>();
}
