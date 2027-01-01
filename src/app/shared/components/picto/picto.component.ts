import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type NomDePicto = 'coche' | 'menu';

@Component({
  selector: 'svg[appPicto]',
  standalone: true,
  template: `
    @switch (appPicto()) {
      @case ('coche') {
        <svg:path
          d="M5 12.5 10 17l9-10"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      }
      @case ('menu') {
        <svg:path
          d="M4 7h16M4 12h16M4 17h16"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
      }
    }
  `,
  host: {
    '[attr.width]': 'taille()',
    '[attr.height]': 'taille()',
    viewBox: '0 0 24 24',
    fill: 'none',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PictoComponent {
  readonly appPicto = input.required<NomDePicto>();
  readonly taille = input(34);
}
