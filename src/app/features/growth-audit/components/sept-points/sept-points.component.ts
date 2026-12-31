import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PILIERS } from '../../piliers';

@Component({
  selector: 'app-sept-points',
  standalone: true,
  templateUrl: './sept-points.component.html',
  styleUrl: './sept-points.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeptPointsComponent {
  protected readonly points = Object.values(PILIERS);
}
