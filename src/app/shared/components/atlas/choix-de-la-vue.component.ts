import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { VueDesRealisations, type Vue } from './vue-des-realisations';

@Component({
  selector: 'app-choix-de-la-vue',
  standalone: true,
  template: `
    <div
      class="choix-de-la-vue"
      role="group"
      aria-label="Vue des réalisations"
      i18n-aria-label="@@atlasChoixDeLaVue"
    >
      @for (option of options; track option.vue) {
        <button
          type="button"
          [attr.aria-pressed]="vues.vue() === option.vue"
          (click)="vues.choisir(option.vue)"
        >
          {{ option.libelle }}
        </button>
      }
    </div>
  `,
  styles: `
    .choix-de-la-vue {
      display: inline-flex;
      padding: 3px;
      border: 1px solid var(--border);
      border-radius: var(--r-pill);
    }

    :host(.en-attente),
    :host(.absent) {
      visibility: hidden;
    }

    :host(.absent) {
      order: 1;
    }

    @media (scripting: none) {
      :host {
        order: 1;
      }
    }

    button {
      min-width: 44px;
      min-height: 48px;
      padding-inline: 0.75rem;
      border-radius: var(--r-pill);
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--text);
      cursor: pointer;
    }

    button[aria-pressed='true'] {
      background: var(--givre);
      color: var(--ink);
    }
  `,
  host: {
    '[class.en-attente]': 'vues.cielDessine() === undefined',
    '[class.absent]': 'vues.cielDessine() === false',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoixDeLaVueComponent {
  protected readonly vues = inject(VueDesRealisations);

  protected readonly options: readonly { readonly vue: Vue; readonly libelle: string }[] = [
    { vue: 'ciel', libelle: $localize`:Vue des réalisations en constellations@@atlasCiel:Ciel` },
    { vue: 'liste', libelle: $localize`:Vue des réalisations en liste@@atlasListe:Liste` },
  ];
}
