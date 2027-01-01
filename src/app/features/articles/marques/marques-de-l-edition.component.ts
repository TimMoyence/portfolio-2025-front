import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { SourceDuRecit } from '../../../core/models/article.model';
import { JourDuSitePipe } from '../../../shared/pipes/date-du-site.pipe';
import { identiteDeRubrique } from '../edition/identite-des-rubriques';

@Component({
  selector: 'app-picto-de-rubrique',
  standalone: true,
  template: `
    <span class="picto" [style.background-color]="identite().couleur" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false"><path [attr.d]="identite().picto" /></svg>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    .picto {
      display: inline-grid;
      place-items: center;
      width: var(--taille-du-picto, 1.75rem);
      height: var(--taille-du-picto, 1.75rem);
      border-radius: 0.5rem;
    }
    svg {
      width: 62%;
      height: 62%;
      fill: none;
      stroke: var(--givre);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PictoDeRubriqueComponent {
  readonly id = input.required<string>();
  protected readonly identite = computed(() => identiteDeRubrique(this.id()));
}

function siteDe(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

@Component({
  selector: 'app-provenance',
  standalone: true,
  imports: [JourDuSitePipe],
  template: `
    <a
      class="provenance"
      [href]="source().url"
      target="_blank"
      rel="noopener noreferrer"
      data-testid="provenance"
    >
      <span class="provenance__publication">{{ libelle() || source().nom }}</span
      >&ngsp;
      @if (!courte()) {
        @if (site(); as site) {
          <span class="provenance__site">{{ site }}</span
          >&ngsp;
        }
        @if (source().publie_le; as date) {
          <time class="provenance__date" [attr.datetime]="date">{{
            date | jourDuSite: 'court'
          }}</time
          >&ngsp;
        }
      }
      <span class="provenance__fleche" aria-hidden="true">↗</span>
    </a>
  `,
  styles: `
    @use '../../../styles-shared/composants/survol';
    .provenance {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 0.4rem;
      color: var(--text-strong);
      font-size: 0.9375rem;
    }
    .provenance__publication {
      font-weight: 500;
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.3em;
    }
    .provenance {
      @include survol.survol-ou-focus {
        .provenance__publication {
          text-decoration-thickness: 2px;
        }
      }
    }
    .provenance__site,
    .provenance__date {
      color: var(--text-mute);
    }
    .provenance__site::before,
    .provenance__date::before {
      content: '·';
      margin-right: 0.4rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProvenanceComponent {
  readonly source = input.required<SourceDuRecit>();
  readonly courte = input(false);
  readonly libelle = input('');
  protected readonly site = computed(() => siteDe(this.source().url));
}
