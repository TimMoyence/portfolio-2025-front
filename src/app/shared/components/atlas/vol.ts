import { DOCUMENT, Location } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import {
  type CanActivateFn,
  type Event as EvenementDuRouteur,
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  Scroll,
} from '@angular/router';
import {
  REQUETE_MOUVEMENT_REDUIT,
  prefereMouvementReduit,
} from '../../../../cours/runtime/core/ecran/mouvement';
import type { Boite } from '../cadre/constellation/formes';
import type { NomDeConstellation } from './constellations';
import { DUREE_DU_VOL, boiteDeLaFiche, boiteEnVol } from './trajectoire';
import type { Vue } from './vue-des-realisations';

export interface ChoixDansLAtlas {
  readonly atlas: Vue | undefined;
  readonly constellation: NomDeConstellation;
  readonly accueil: string | undefined;
}

const REOUVERTE = 'reouverte';

const etatDeLEntree = (): Readonly<Record<string, unknown>> =>
  (history.state as Readonly<Record<string, unknown>> | null) ?? {};

interface Vol {
  readonly sens: 'aller' | 'retour';
  readonly constellation: NomDeConstellation;
  readonly depart: Boite;
  readonly debut: number;
  readonly arrivee: Promise<void>;
  readonly poser: () => void;
}

export interface PlaceEnVol {
  readonly constellation: NomDeConstellation;
  readonly cle: string;
  readonly boite: Boite;
  readonly part: number;
}

@Injectable({ providedIn: 'root' })
export class VolDuCiel {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly adresses = inject(Location);
  private readonly echecs = new Set<string>();
  private vol: Vol | undefined;
  private origine: ChoixDansLAtlas | undefined;
  private quittee: { readonly choix: ChoixDansLAtlas; readonly defile: number } | undefined;

  readonly accueil = signal<string | undefined>(undefined);
  readonly aReprendre = signal<NomDeConstellation | undefined>(undefined);

  suivre(): () => void {
    const mouvement = matchMedia(REQUETE_MOUVEMENT_REDUIT);
    const auReglage = (): void => {
      if (mouvement.matches) this.poser();
    };
    mouvement.addEventListener('change', auReglage);
    if (this.router.navigated) this.nommerLAccueil();
    const navigations = this.router.events.subscribe((evenement) => this.suivreLaRoute(evenement));
    return () => {
      mouvement.removeEventListener('change', auReglage);
      navigations.unsubscribe();
      this.poser();
    };
  }

  arrivee(): Promise<void> | undefined {
    return this.vol?.sens === 'aller' ? this.vol.arrivee : undefined;
  }

  vientDOuvrir(): boolean {
    const navigation = this.router.getCurrentNavigation();
    const etat = navigation?.extras.state;
    if (navigation?.trigger !== 'imperative') return false;
    if (this.router.navigated && etat?.['deFicheEnFiche']) return true;
    return !!this.choixEnCours() && (this.router.navigated || etat?.[REOUVERTE] === true);
  }

  ouverte(): void {
    const etat = etatDeLEntree();
    if (etat[REOUVERTE]) history.replaceState({ ...etat, [REOUVERTE]: undefined }, '');
  }

  place(largeur: number, hauteur: number): PlaceEnVol | undefined {
    if (!this.vol) return undefined;
    const { sens, constellation, depart, debut } = this.vol;
    const arrivee =
      sens === 'aller' ? boiteDeLaFiche(largeur, hauteur, 0) : this.boiteDansLAtlas(constellation);
    const part = Math.min(1, (performance.now() - debut) / DUREE_DU_VOL);
    return {
      constellation,
      cle: `${sens}·${debut}`,
      boite: arrivee ? boiteEnVol(depart, arrivee, part) : depart,
      part,
    };
  }

  private suivreLaRoute(evenement: EvenementDuRouteur): void {
    if (evenement instanceof NavigationStart) this.partir(evenement);
    else if (evenement instanceof NavigationEnd) {
      this.origine = this.choixEnCours();
      this.nommerLAccueil();
    } else if (evenement instanceof Scroll) this.arriver(evenement.position);
    else if (evenement instanceof NavigationError) {
      this.renoncer();
      this.nommerLAccueil(this.accueil());
      void this.rouvrir(evenement, this.choixEnCours());
    } else if (
      evenement instanceof NavigationCancel &&
      evenement.code !== NavigationCancellationCode.SupersededByNewNavigation
    ) {
      this.renoncer();
      this.nommerLAccueil(this.accueil());
    }
  }

  private async rouvrir(
    { url, error }: NavigationError,
    choix: ChoixDansLAtlas | undefined,
  ): Promise<void> {
    const echec = String(error);
    if (!this.echecs.has(echec)) {
      this.echecs.add(echec);
      return;
    }
    const quittee = this.router.url;
    const adresse = this.adresses.prepareExternalUrl(url);
    const servie = await fetch(adresse, { method: 'HEAD' }).then(
      ({ ok }) => ok,
      () => false,
    );
    if (!servie || this.router.getCurrentNavigation() || this.router.url !== quittee) return;
    history.pushState({ ...choix, [REOUVERTE]: true }, '', adresse);
    location.reload();
  }

  private nommerLAccueil(repris?: string): void {
    if (this.router.url.split(/[?#]/)[0] !== '/') return;
    const etat = etatDeLEntree();
    const connu = etat['accueil'] as string | undefined;
    const accueil = connu ?? repris ?? String(performance.timeOrigin + performance.now());
    if (!connu) history.replaceState({ ...etat, accueil }, '');
    this.accueil.set(accueil);
  }

  private choixEnCours(): ChoixDansLAtlas | undefined {
    const etat = this.router.getCurrentNavigation()?.extras.state;
    return etat?.['constellation'] === undefined ? undefined : (etat as ChoixDansLAtlas);
  }

  private partir({ navigationTrigger }: NavigationStart): void {
    const choix = this.choixEnCours();
    const imperative = navigationTrigger === 'imperative';
    if (imperative && this.vol?.sens === 'aller' && choix?.constellation === this.vol.constellation)
      return;
    this.renoncer();
    if (imperative && choix?.atlas === 'ciel') {
      const depart = this.boiteDansLAtlas(choix.constellation);
      if (depart) this.decoller('aller', choix.constellation, depart);
    } else if (
      !imperative &&
      this.origine?.accueil &&
      this.router.getCurrentNavigation()?.extras.state?.['accueil'] === this.origine.accueil &&
      !choix
    ) {
      this.quittee = { choix: this.origine, defile: scrollY };
      this.aReprendre.set(this.origine.constellation);
    }
  }

  private arriver(position: readonly [number, number] | null): void {
    if (this.vol?.sens !== 'aller' && !this.quittee) return;
    const [left, top] = position ?? [0, 0];
    scrollTo({ left, top, behavior: 'instant' });
    this.poser();
    if (this.quittee?.choix.atlas === 'ciel') {
      this.decoller(
        'retour',
        this.quittee.choix.constellation,
        boiteDeLaFiche(innerWidth, innerHeight, this.quittee.defile),
      );
    }
    this.quittee = undefined;
  }

  private decoller(sens: Vol['sens'], constellation: NomDeConstellation, depart: Boite): void {
    if (prefereMouvementReduit()) return;
    let poser = (): void => undefined;
    const arrivee = new Promise<void>((suite) => (poser = suite));
    const vol: Vol = { sens, constellation, depart, debut: performance.now(), arrivee, poser };
    this.vol = vol;
    this.document.documentElement.setAttribute('data-vol', sens);
    setTimeout(() => {
      if (sens === 'aller') poser();
      else if (this.vol === vol) this.poser();
    }, DUREE_DU_VOL);
  }

  private renoncer(): void {
    this.poser();
    this.quittee = undefined;
    this.aReprendre.set(undefined);
  }

  private poser(): void {
    this.vol?.poser();
    this.vol = undefined;
    this.document.documentElement.removeAttribute('data-vol');
  }

  private boiteDansLAtlas(constellation: NomDeConstellation): Boite | undefined {
    return this.document
      .querySelector(`.atlas__figure[data-constellation="${constellation}"]`)
      ?.getBoundingClientRect();
  }
}

export const apresLeVol =
  (charger: () => Promise<unknown>): CanActivateFn =>
  () => {
    const arrivee = inject(VolDuCiel).arrivee();
    return arrivee ? Promise.all([charger(), arrivee]).then(() => true) : true;
  };
