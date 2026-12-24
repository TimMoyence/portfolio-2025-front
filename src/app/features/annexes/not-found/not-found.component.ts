import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HTTP_RESPONSE_STATUS } from '../../../core/ssr/http-response-status';

type Etoile = readonly [x: number, y: number, rayon: number];

const QUATRE: readonly Etoile[] = [
  [62, 10, 2.6],
  [37, 47, 1.8],
  [12, 84, 3],
  [62, 84, 2.2],
  [86, 84, 1.8],
  [62, 124, 3.2],
];

const ZERO: readonly Etoile[] = [
  [150, 8, 3],
  [177, 27, 2],
  [186, 66, 2.6],
  [176, 106, 1.8],
  [150, 126, 3.2],
  [124, 106, 2.2],
  [114, 66, 1.8],
  [123, 27, 2.6],
];

const DECALAGE_DU_SECOND_QUATRE = 202;

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {
  protected readonly etoiles: readonly Etoile[] = [
    ...QUATRE,
    ...ZERO,
    ...QUATRE.map(([x, y, rayon]): Etoile => [x + DECALAGE_DU_SECOND_QUATRE, y, rayon]),
  ];

  constructor() {
    inject(HTTP_RESPONSE_STATUS, { optional: true })?.set(404);
  }
}
