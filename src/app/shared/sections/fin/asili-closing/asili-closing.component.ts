import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { QuestionDeFaq } from '../../../offre/prix-et-delai';
import { type AsiliCta, AsiliCtaBandComponent } from '../asili-cta-band/asili-cta-band.component';
import { AsiliFaqComponent } from '../asili-faq/asili-faq.component';

export interface AsiliClosing {
  readonly faq: { readonly title: string; readonly items: readonly QuestionDeFaq[] };
  readonly cta: AsiliCta;
}

@Component({
  selector: 'app-asili-closing',
  standalone: true,
  imports: [AsiliFaqComponent, AsiliCtaBandComponent],
  template: `
    @let faq = contenu().faq;
    <app-asili-faq [title]="faq.title" [items]="faq.items" />
    <app-asili-cta-band [contenu]="contenu().cta" />
  `,
  styles: ':host { display: contents; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsiliClosingComponent {
  readonly contenu = input.required<AsiliClosing>();
}
