import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TenirDansSaPlaceDirective } from '../../../../shared/slides/session/activite/tenir-dans-sa-place.directive';
import type { CorrectionAffichee } from './corrections-affichees';

@Component({
  selector: 'app-cours-bandeau-correction',
  standalone: true,
  imports: [TenirDansSaPlaceDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (revele() && corrections().length > 0) {
      <aside class="cours-correction" data-testid="cours-correction" aria-live="polite">
        <p class="cours-correction__titre" i18n="@@coursCorrectionTitre">Correction</p>
        <div class="cours-correction__place">
          <dl class="cours-correction__liste" appTenirDansSaPlace>
            @for (ligne of corrections(); track $index) {
              <div class="cours-correction__ligne">
                <dt>{{ ligne.enonce }}</dt>
                <dd>{{ ligne.bonneReponse }}</dd>
              </div>
            }
          </dl>
        </div>
      </aside>
    }
  `,
  styles: `
    :host {
      display: block;
    }

    .cours-correction {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      gap: 0.5rem;
      margin: 0 1.5rem 1.5rem;
      max-block-size: 27rem;
      box-sizing: border-box;
      padding: 1rem 1.25rem;
      border-inline-start: 0.375rem solid var(--success, #2f7d4f);
      border-radius: 0.75rem;
      background: var(--brume, #eef3f8);
      box-shadow: 0 0.5rem 1.5rem rgba(10, 18, 32, 0.18);
    }

    .cours-correction__titre {
      margin: 0;
      font-weight: 700;
      font-size: 1.1rem;
    }

    .cours-correction__place {
      min-block-size: 0;
    }

    .cours-correction__liste {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
      gap: 0.35rem 1.5rem;
      margin: 0;
    }

    .cours-correction__ligne {
      display: flex;
      flex-wrap: wrap;
      gap: 0.125rem 1rem;
      justify-content: space-between;
      align-items: baseline;
      min-inline-size: 0;
    }

    .cours-correction__ligne dt {
      min-inline-size: 0;
      font-size: 1rem;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }

    .cours-correction__ligne dd {
      margin: 0;
      font-weight: 700;
      font-size: 1.25rem;
      line-height: 1.25;
      font-variant-numeric: tabular-nums;
      overflow-wrap: anywhere;
    }
  `,
})
export class CoursBandeauCorrectionComponent {
  readonly corrections = input.required<readonly CorrectionAffichee[]>();
  readonly revele = input.required<boolean>();
}
