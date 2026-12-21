import { Component, PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router, type Routes } from '@angular/router';
import { readJson, removeKey } from '../../cours/runtime/core/participant/storage';
import {
  CLE_DU_BANDEAU_LU,
  CookieBannerComponent,
} from '../../app/shared/components/cadre/cookie-banner/cookie-banner.component';
import { VERSIONS_DES_TEXTES_LEGAUX } from '../../app/core/config/textes-legaux';

@Component({ selector: 'app-page-vide', template: '' })
class PageVideComponent {}

const ROUTES: Routes = [
  { path: '', component: PageVideComponent },
  { path: 'ancien', redirectTo: 'formations' },
  { path: 'formations', component: PageVideComponent },
  { path: 'formations/:slug', component: PageVideComponent },
  { path: 'privacy', component: PageVideComponent },
  { path: 'interdit', component: PageVideComponent, canActivate: [() => false] },
];

export const VERSION_LUE = VERSIONS_DES_TEXTES_LEGAUX.confidentialite;

export interface BandeauMonte {
  readonly fixture: ComponentFixture<CookieBannerComponent>;
  readonly visible: () => boolean;
  readonly versionNotee: () => string | null;
  readonly naviguer: (url: string) => Promise<void>;
}

const configurer = (plateforme: 'browser' | 'server'): void => {
  TestBed.configureTestingModule({
    imports: [CookieBannerComponent],
    providers: [provideRouter(ROUTES), { provide: PLATFORM_ID, useValue: plateforme }],
  });
};

export function monterLeBandeau(plateforme: 'browser' | 'server' = 'browser'): BandeauMonte {
  configurer(plateforme);
  return bandeauCree();
}

export async function monterLeBandeauApres(avant: string): Promise<BandeauMonte> {
  configurer('browser');
  await TestBed.inject(Router).navigateByUrl(avant);
  return bandeauCree();
}

function bandeauCree(): BandeauMonte {
  const fixture = TestBed.createComponent(CookieBannerComponent);
  fixture.detectChanges();
  const router = TestBed.inject(Router);
  return {
    fixture,
    visible: () => {
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).querySelector('.cookie-banner') !== null;
    },
    versionNotee: () => readJson<string>(CLE_DU_BANDEAU_LU),
    naviguer: async (url) => {
      await router.navigateByUrl(url);
      fixture.detectChanges();
    },
  };
}

export const oublierLeBandeau = (): void => removeKey(CLE_DU_BANDEAU_LU);
