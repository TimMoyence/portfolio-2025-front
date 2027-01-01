import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import type { ActivatedRouteSnapshot, Data } from '@angular/router';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AdresseAVerifierComponent } from './shared/components/auth/adresse-a-verifier/adresse-a-verifier.component';
import { FooterComponent } from './shared/components/cadre/footer/footer.component';
import { CookieBannerComponent } from './shared/components/cadre/cookie-banner/cookie-banner.component';
import { teintesDuLieu } from './shared/components/cadre/lieu/ambiances';
import { LieuComponent } from './shared/components/cadre/lieu/lieu.component';
import { RecitDuLieu } from './shared/components/cadre/lieu/recit-du-lieu';
import { NavbarComponent } from './shared/components/cadre/navbar/navbar.component';
import { SeoManagerComponent } from './shared/components/seo-manager.component';
import { SessionRetryComponent } from './shared/components/auth/session-retry/session-retry.component';
import { SkipLinkComponent } from './shared/components/skip-link.component';

type FondDePage = 'nuit' | 'jour';

function donneesDeLaPage(racine: ActivatedRouteSnapshot): Data {
  let route = racine;
  while (route.firstChild) {
    route = route.firstChild;
  }
  return route.data;
}

const porteLaCoquille = (donnees: Data): boolean => donnees['coquille'] !== false;

const fondDeLaPage = (donnees: Data): FondDePage =>
  (donnees['fond'] as FondDePage | undefined) ?? 'jour';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    LieuComponent,
    NavbarComponent,
    SeoManagerComponent,
    FooterComponent,
    SkipLinkComponent,
    CookieBannerComponent,
    SessionRetryComponent,
    AdresseAVerifierComponent,
  ],
  template: `
    <app-seo-manager></app-seo-manager>
    <app-lieu [lieu]="lieu()" />
    @if (coquille()) {
      <app-skip-link></app-skip-link>
    }
    <div [class.min-h-screen]="coquille()" [class.text-scheme-text]="coquille()">
      @if (coquille()) {
        <app-navbar [class.sur-l-eau]="surLEau()" [style.--haut]="hautDuQuai()"></app-navbar>
      }
      <main id="main-content" role="main" tabindex="-1">
        <div [class.sous-le-menu]="coquille()">
          @if (coquille()) {
            <app-adresse-a-verifier />
          }
          <app-session-retry />
        </div>
        <router-outlet></router-outlet>
      </main>
      @if (coquille()) {
        <app-footer></app-footer>
        @defer (on idle; on timer(2s)) {
          <app-cookie-banner></app-cookie-banner>
        }
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      main:focus-visible {
        outline: none;
      }
    `,
  ],
  host: { '(mousedown)': 'garderLeBoutonSousLaSouris($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  title = 'portfolio-app';

  private readonly router = inject(Router);

  private readonly document = inject(DOCUMENT);

  private readonly pagesOuvertes = this.router.events.pipe(
    filter((evenement) => evenement instanceof NavigationEnd),
    map(() => donneesDeLaPage(this.router.routerState.snapshot.root)),
  );

  protected readonly coquille = toSignal(this.pagesOuvertes.pipe(map(porteLaCoquille)), {
    initialValue: true,
  });

  protected readonly lieu = toSignal(
    this.pagesOuvertes.pipe(map((donnees) => (donnees['lieu'] as string | undefined) ?? null)),
    { initialValue: null },
  );

  protected readonly hautDuQuai = computed(() => {
    const lieu = this.lieu();
    return lieu === null ? null : teintesDuLieu(lieu)[0];
  });

  private readonly scene = inject(RecitDuLieu).etat;

  protected readonly surLEau = computed(() => this.lieu() !== null && this.scene() === 'prete');

  protected garderLeBoutonSousLaSouris(appui: MouseEvent): void {
    if (!matchMedia('(hover: hover)').matches) return;
    if (appui.target instanceof Element && appui.target.closest('form [type="submit"]')) {
      appui.preventDefault();
    }
  }

  constructor() {
    this.pagesOuvertes
      .pipe(map(fondDeLaPage), takeUntilDestroyed())
      .subscribe((fond) => this.document.documentElement.setAttribute('data-fond', fond));
  }
}
