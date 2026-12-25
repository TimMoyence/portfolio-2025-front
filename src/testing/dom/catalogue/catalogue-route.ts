import { Location } from '@angular/common';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { harnaisDuSite } from '../../formations/formation-servie';

export interface CatalogueRoute {
  readonly fixture: ComponentFixture<unknown>;
  readonly racine: () => HTMLElement;
  readonly ouvrir: (url: string) => Promise<void>;
  readonly retour: () => Promise<void>;
  readonly adresse: () => string;
  readonly navigationsDepuis: (depart: number) => readonly string[];
  readonly nombreDeNavigations: () => number;
  readonly rendre: () => void;
}

export async function catalogueRoute(): Promise<CatalogueRoute> {
  const harnais = await harnaisDuSite();
  const location = TestBed.inject(Location);
  const navigations: string[] = [];
  const router = TestBed.inject(Router);
  router.setUpLocationChangeListener();
  router.events.subscribe((evenement) => {
    if (evenement instanceof NavigationStart) {
      navigations.push(evenement.url);
    }
  });
  const rendre = (): void => harnais.detectChanges();
  return {
    fixture: harnais.fixture,
    racine: () => harnais.routeNativeElement as HTMLElement,
    ouvrir: async (url) => {
      await harnais.navigateByUrl(url);
      rendre();
    },
    retour: async () => {
      const arrivee = firstValueFrom(
        router.events.pipe(filter((evenement) => evenement instanceof NavigationEnd)),
      );
      location.back();
      await arrivee;
      rendre();
    },
    adresse: () => location.path(),
    navigationsDepuis: (depart) => navigations.slice(depart),
    nombreDeNavigations: () => navigations.length,
    rendre,
  };
}
