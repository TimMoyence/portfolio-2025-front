import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  NgZone,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, map } from 'rxjs';
import { persistJson, readJson } from '../../../../../cours/runtime/core/participant/storage';
import { VERSIONS_DES_TEXTES_LEGAUX } from '../../../../core/config/textes-legaux';

export const CLE_DU_BANDEAU_LU = 'fp.bandeau-cookies-lu';

const DUREE_D_AFFICHAGE_MS = 35_000;

const cheminDe = (url: string): string => url.split(/[?#]/u)[0];

@Component({
  selector: 'app-cookie-banner',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './cookie-banner.component.html',
  styleUrl: './cookie-banner.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CookieBannerComponent {
  private readonly version = VERSIONS_DES_TEXTES_LEGAUX.confidentialite;
  private delai: ReturnType<typeof setTimeout> | undefined;

  protected readonly visible = signal(
    isPlatformBrowser(inject(PLATFORM_ID)) && readJson<string>(CLE_DU_BANDEAU_LU) !== this.version,
  );

  constructor() {
    if (!this.visible()) {
      return;
    }
    const zone = inject(NgZone);
    const router = inject(Router);
    inject(DestroyRef).onDestroy(() => clearTimeout(this.delai));
    const comprisDansLaZone = (): void => zone.run(() => this.compris());
    afterNextRender(() => {
      this.delai = zone.runOutsideAngular(() =>
        setTimeout(comprisDansLaZone, DUREE_D_AFFICHAGE_MS),
      );
    });
    let depart = router.navigated ? cheminDe(router.url) : null;
    router.events
      .pipe(
        filter((evenement) => evenement instanceof NavigationEnd && this.visible()),
        map((evenement) => cheminDe((evenement as NavigationEnd).urlAfterRedirects)),
        takeUntilDestroyed(),
      )
      .subscribe((chemin) => {
        depart ??= chemin;
        if (chemin !== depart) {
          this.compris();
        }
      });
  }

  protected compris(): void {
    clearTimeout(this.delai);
    persistJson(CLE_DU_BANDEAU_LU, this.version);
    this.visible.set(false);
  }
}
