import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { QuestionDeFaq } from '../../../offre/prix-et-delai';

@Component({
  selector: 'app-asili-faq',
  standalone: true,
  templateUrl: './asili-faq.component.html',
  styleUrls: ['./asili-faq.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsiliFaqComponent {
  readonly title = input.required<string>();

  readonly items = input.required<readonly QuestionDeFaq[]>();
}
