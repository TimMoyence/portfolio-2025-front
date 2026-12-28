import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PILIERS } from '../../piliers';

const GRANDE_OURSE = [
  { x: 24, y: 133, numero: { x: 24, y: 164 } },
  { x: 100, y: 87, numero: { x: 100, y: 70 } },
  { x: 160, y: 91, numero: { x: 160, y: 74 } },
  { x: 234, y: 89, numero: { x: 234, y: 72 } },
  { x: 276, y: 133, numero: { x: 276, y: 164 } },
  { x: 373, y: 84, numero: { x: 373, y: 115 } },
  { x: 353, y: 17, numero: { x: 335, y: 22 } },
] as const;

@Component({
  selector: 'app-sept-points',
  standalone: true,
  templateUrl: './sept-points.component.html',
  styleUrl: './sept-points.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeptPointsComponent {
  protected readonly etoiles = GRANDE_OURSE;
  protected readonly trace = `M${[0, 1, 2, 3, 4, 5, 6, 3]
    .map((rang) => `${GRANDE_OURSE[rang].x} ${GRANDE_OURSE[rang].y}`)
    .join('L')}`;
  protected readonly points = Object.values(PILIERS);
}
