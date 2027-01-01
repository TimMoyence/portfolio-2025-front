import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface AsiliMethodStep {
  readonly title: string;
  readonly desc: string;
  readonly livrable?: string;
  readonly duree?: string;
}

@Component({
  selector: 'app-asili-method',
  standalone: true,
  templateUrl: './asili-method.component.html',
  styleUrls: ['./asili-method.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsiliMethodComponent {
  readonly steps = input.required<readonly AsiliMethodStep[]>();
}
