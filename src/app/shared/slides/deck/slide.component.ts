import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-slide',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="slide" [id]="id()" role="region" aria-roledescription="slide">
      <ng-content />
    </section>
  `,
  styles: `
    .slide {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
      box-sizing: border-box;
    }
  `,
})
export class SlideComponent {
  readonly id = input.required<string>();
}
