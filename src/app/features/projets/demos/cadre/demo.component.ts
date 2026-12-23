import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';

@Component({
  selector: 'app-demo',
  standalone: true,
  template: `
    <section class="demo wrap" aria-labelledby="demo-titre">
      <div class="demo-cadre">
        <header class="demo-tete">
          <p class="demo-mention" i18n="@@demoMention">Démonstration, données fictives</p>
          <h2 id="demo-titre">{{ titre() }}</h2>
          <p class="demo-consigne">{{ consigne() }}</p>
        </header>
        <div class="demo-champs"><ng-content select="[champs]" /></div>
        <div class="demo-rendu">
          <ng-content select="[figure]" />
          <div id="demo-resultat" class="demo-resultat" role="status">
            @if (refus()) {
              <p>{{ refus() }}</p>
            } @else {
              <ng-content />
            }
          </div>
        </div>
      </div>
    </section>
  `,
  styleUrl: './demo.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemoComponent {
  readonly titre = input.required<string>();
  readonly consigne = input.required<string>();
  readonly refus = input<string>();
}
