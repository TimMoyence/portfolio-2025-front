import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { REQUETE_MOUVEMENT_REDUIT } from '../../../../cours/runtime/core/ecran/mouvement';
import { DUREE_DU_VOL, boiteDeLaFiche, boiteEnVol } from './trajectoire';
import { VolDuCiel, apresLeVol } from './vol';
import type { Vue } from './vue-des-realisations';

@Component({ template: '' })
class PageVideComponent {}

const VIGNETTE = { left: 100, top: 200, width: 80, height: 50 };

const volEnCours = (): string | null => document.documentElement.getAttribute('data-vol');

describe('VOL-1 · la trajectoire du vol', () => {
  it('VOL-1 · la constellation occupe la droite sur un écran large, toute la largeur sinon', () => {
    const large = boiteDeLaFiche(1440, 800, 0);

    expect(large.left).toBeGreaterThan(720);
    expect(large.left + large.width).toBeLessThanOrEqual(1440);
    expect(boiteDeLaFiche(1023, 800, 0)).toEqual(
      jasmine.objectContaining({ left: 0, width: 1023 }),
    );
  });

  it('INT-5 · au téléphone, la constellation commence sous le lien de retour et finit où elle finissait', () => {
    const { top, height } = boiteDeLaFiche(390, 844, 0);

    expect(top + 0.1 * 390).toBeGreaterThanOrEqual(160);
    expect(top + height).toBe(96 + 844 / 2);
  });

  it('VOL-1 · la page défile de 150 px : la constellation monte de 150 px', () => {
    expect(boiteDeLaFiche(1440, 800, 0).top - boiteDeLaFiche(1440, 800, 150).top).toBe(150);
  });

  it('VOL-1 · part de la vignette, arrive derrière la fiche, sans jamais dépasser', () => {
    const arrivee = boiteDeLaFiche(1440, 800, 0);

    expect(boiteEnVol(VIGNETTE, arrivee, -1)).toEqual(VIGNETTE);
    expect(boiteEnVol(VIGNETTE, arrivee, 0.5).left).toBeCloseTo((100 + arrivee.left) / 2, 6);
    expect(boiteEnVol(VIGNETTE, arrivee, 2)).toEqual(arrivee);
  });
});

describe('VOL-1 · le vol suit la navigation', () => {
  let vol: VolDuCiel;
  let router: Router;
  let vignette: HTMLElement;
  let arreter: () => void;
  let reduit: boolean;
  let auReglage: () => void;
  let charger: jasmine.Spy<() => Promise<unknown>>;

  const choisir = (atlas: Vue): Promise<boolean> =>
    router.navigateByUrl('/fiche', { state: { atlas, constellation: 'Lyre' } });

  const decoller = async (): Promise<{ readonly ouverte: Promise<boolean> }> => {
    const ouverte = choisir('ciel');
    await Promise.resolve();
    expect(volEnCours()).toBe('aller');
    return { ouverte };
  };

  beforeEach(() => {
    jasmine.clock().install();
    reduit = false;
    const natif = window.matchMedia.bind(window);
    spyOn(window, 'matchMedia').and.callFake((requete) =>
      requete === REQUETE_MOUVEMENT_REDUIT
        ? ({
            get matches() {
              return reduit;
            },
            addEventListener: (_: string, suite: () => void) => (auReglage = suite),
            removeEventListener: () => undefined,
          } as unknown as MediaQueryList)
        : natif(requete),
    );
    charger = jasmine.createSpy('charger').and.resolveTo(PageVideComponent);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: PageVideComponent },
          {
            path: 'fiche',
            canActivate: [apresLeVol(() => charger())],
            component: PageVideComponent,
          },
          { path: 'contact', component: PageVideComponent },
        ]),
      ],
    });
    vignette = document.createElement('div');
    vignette.className = 'atlas__figure';
    vignette.dataset['constellation'] = 'Lyre';
    document.body.append(vignette);
    vol = TestBed.inject(VolDuCiel);
    router = TestBed.inject(Router);
    arreter = vol.suivre();
  });

  afterEach(() => {
    arreter();
    vignette.remove();
    jasmine.clock().uninstall();
  });

  it('VOL-1 · choisie dans le ciel : la page se charge pendant le vol et attend son arrivée', async () => {
    const { ouverte } = await decoller();

    expect(vol.place(1440, 800)?.constellation).toBe('Lyre');
    jasmine.clock().tick(DUREE_DU_VOL - 1);
    expect(router.url).toBe('/');

    jasmine.clock().tick(1);
    expect(await ouverte).toBeTrue();
    expect(charger).toHaveBeenCalledTimes(1);
    expect(router.url).toBe('/fiche');
  });

  it('VOL-1 · choisie dans la liste : aucun vol', async () => {
    expect(await choisir('liste')).toBeTrue();
    expect(volEnCours()).toBeNull();
    expect(charger).not.toHaveBeenCalled();
  });

  it('VOL-1 · chargement en échec : le vol cesse et la page reste', async () => {
    charger.and.rejectWith(new Error('réseau coupé'));

    await expectAsync(choisir('ciel')).toBeRejected();
    expect(volEnCours()).toBeNull();
    expect(vol.place(1440, 800)).toBeUndefined();
    expect(router.url).toBe('/');
  });

  it('VOL-3 · mouvement réduit : aucun vol ; activé pendant un vol : arrivée aussitôt', async () => {
    const { ouverte } = await decoller();
    reduit = true;
    auReglage();

    expect(await ouverte).toBeTrue();
    expect(volEnCours()).toBeNull();

    await router.navigateByUrl('/');
    expect(await choisir('ciel')).toBeTrue();
    expect(volEnCours()).toBeNull();
  });

  it('VOL-4 · une autre page choisie pendant le vol : elle l emporte', async () => {
    const { ouverte } = await decoller();

    expect(await router.navigateByUrl('/contact')).toBeTrue();
    expect(await ouverte).toBeFalse();
    expect(volEnCours()).toBeNull();
    expect(router.url).toBe('/contact');
  });
});
