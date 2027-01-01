import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ArticleHttpAdapter } from '../../../core/adapters/article-http.adapter';
import { injecterLocaleDeLaPage } from '../../../core/config/locale-de-la-page';
import type { PublishedArticle } from '../../../core/models/article.model';
import { DateDuSitePipe } from '../../../shared/pipes/date-du-site.pipe';

@Component({
  selector: 'app-derniere-edition',
  standalone: true,
  imports: [RouterLink, DateDuSitePipe],
  template: `
    <section class="section-pad" data-testid="derniere-edition">
      <div class="wrap">
        @if (edition(); as edition) {
          <a class="une" [routerLink]="['/articles', edition.slug]">
            <span class="une__date">
              <ng-container i18n="@@homeJournalDate">Dans le journal, le</ng-container>&ngsp;<time
                [attr.datetime]="edition.published_at"
                >{{ edition.published_at | dateDuSite }}</time
              >
            </span>
            <h2 class="h-xl">{{ edition.title }}</h2>
            <p>{{ edition.excerpt }}</p>
          </a>
        } @else {
          <div class="une">
            <h2 class="h-xl" i18n="@@homeJournalTitre">
              La veille IA de la nuit, triée chaque matin.
            </h2>
            <a class="lien" routerLink="/articles" i18n="@@homeJournalLien">Lire le journal</a>
          </div>
        }
      </div>
    </section>
  `,
  styleUrl: './derniere-edition.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DerniereEditionComponent {
  protected readonly edition = signal<PublishedArticle | null>(null);

  constructor() {
    const api = inject(ArticleHttpAdapter);
    const locale = injecterLocaleDeLaPage();
    const destruction = inject(DestroyRef);
    afterNextRender(() => {
      api
        .list(locale, 1)
        .pipe(
          map(({ items }) => items.at(0) ?? null),
          catchError(() => of(null)),
          takeUntilDestroyed(destruction),
        )
        .subscribe((edition) => this.edition.set(edition));
    });
  }
}
