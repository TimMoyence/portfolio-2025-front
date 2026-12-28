import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
  AsiliCtaBandComponent,
  type AsiliCtaAction,
} from '../asili-cta-band/asili-cta-band.component';
import type { QuestionDeFaq } from '../../../offre/prix-et-delai';
import { AsiliFaqComponent } from '../asili-faq/asili-faq.component';

export interface AsiliClosing {
  readonly faq: {
    readonly kicker: string;
    readonly title: string;
    readonly items: readonly QuestionDeFaq[];
  };
  readonly cta: {
    readonly kicker: string;
    readonly title: string;
    readonly actions: readonly AsiliCtaAction[];
  };
}

@Component({
  selector: 'app-asili-closing',
  standalone: true,
  imports: [AsiliFaqComponent, AsiliCtaBandComponent],
  template: `
    @let faq = contenu().faq;
    <div class="vers-l-aube">
      <ng-content />
      <app-asili-faq [kicker]="faq.kicker" [title]="faq.title" [items]="faq.items" />
    </div>
    <app-asili-cta-band [contenu]="contenu().cta" />
  `,
  styles: ':host { display: contents; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsiliClosingComponent {
  readonly contenu = input.required<AsiliClosing>();
}
