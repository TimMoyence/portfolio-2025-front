import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import {
  REQUETE_MOUVEMENT_REDUIT,
  ecranASurvol,
} from '../../../../../cours/runtime/core/ecran/mouvement';
import { boiteDeLaFiche } from '../../atlas/trajectoire';
import { VolDuCiel, type PlaceEnVol } from '../../atlas/vol';
import { VueDesRealisations } from '../../atlas/vue-des-realisations';
import type { Demande } from './champ';
import { PORTEE_DU_VOILE, ouvrirLaCarte, tailler } from './ciel/carte';
import { figureDeLaPage, figureDeLaSection, rangDeLaFigure, sectionActive } from './ciel/ciel';
import { JOUR, NUIT } from './ciel/marques';
import {
  agrandirLeMonde,
  avancer,
  creerLeMonde,
  marquesDuMonde,
  type DemandeDessinee,
  type PlaceDansLEcran,
} from './ciel/scene';
import { estTenue, liensDesEtapes, sommetsDuContour, type Boite } from './formes';
import { POINTEUR_INACTIF, ondeDuPointeur, suivreLePointeur } from './pointeur';
import type { Position } from './voisins';

const TEXTES = 'h1, h2, h3, h4, h5, h6, .kicker, p, li, blockquote, .ai-t, .ai-d';
const SECONDES_MAXIMALES = 0.5;
const TRAVAIL_SOUPLE = 8;
const REPOS_PAR_TRAVAIL = 2;
const REPOS_AU_PLUS = 250;

const hasard = (): number => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

const centre = (element: Element): Position => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

const densite = (): number => Math.min(devicePixelRatio || 1, 2);

const etendueDe = (toile: HTMLCanvasElement) => ({
  largeur: Math.max(1, toile.clientWidth),
  hauteur: Math.max(1, toile.clientHeight),
});

const aLEcran = ({ top, bottom, width }: DOMRect, hauteur: number, marge = 0): boolean =>
  width > 0 && bottom > -marge && top < hauteur + marge;

const lireLesTextes = (hauteur: number): Boite[] => {
  const etendue = document.createRange();
  return [...document.querySelectorAll(TEXTES)].flatMap((bloc) => {
    if (
      !aLEcran(bloc.getBoundingClientRect(), hauteur, PORTEE_DU_VOILE) ||
      getComputedStyle(bloc).visibility === 'hidden'
    ) {
      return [];
    }
    etendue.selectNodeContents(bloc);
    const boite = etendue.getBoundingClientRect();
    return boite.width > 0 ? [boite] : [];
  });
};

const couvreLEcran = ({ left, top, right, bottom }: DOMRect): boolean =>
  left <= 0 && top <= 0 && right >= innerWidth && bottom >= innerHeight;

const recopier = (
  source: HTMLCanvasElement | null,
  toile: HTMLCanvasElement,
  { left, top, width, height }: Boite,
): void => {
  const contexte = toile.getContext('2d');
  if (!contexte) return;
  tailler(toile, width, height);
  contexte.clearRect(0, 0, width, height);
  if (source) contexte.drawImage(source, -left, -top);
};

@Component({
  selector: 'app-constellation',
  standalone: true,
  template: `@if (navigateur) {
    <canvas #toile class="asili-field" aria-hidden="true"></canvas>
  }`,
  styles: `
    .asili-field {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      z-index: -2;
      pointer-events: none;
    }

    @media print {
      .asili-field {
        display: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConstellationComponent {
  protected readonly navigateur = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly toile = viewChild<ElementRef<HTMLCanvasElement>>('toile');
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly vues = inject(VueDesRealisations);
  private readonly vols = inject(VolDuCiel);
  private readonly cles = new WeakMap<Element, string>();
  private prochaineCle = 0;

  constructor() {
    afterNextRender(() => {
      this.destroyRef.onDestroy(this.vols.suivre());
      this.demarrer();
    });
  }

  private cle(element: Element): string {
    const connue = this.cles.get(element);
    if (connue) return connue;
    const nouvelle = `forme-${this.prochaineCle++}`;
    this.cles.set(element, nouvelle);
    return nouvelle;
  }

  private lireLesFormes(reduit: boolean): DemandeDessinee[] {
    const sections: DemandeDessinee[] = [];
    for (const hote of document.querySelectorAll('app-asili-method, app-asili-ai-method')) {
      const sommets = [...hote.querySelectorAll('.num, .ai-n')].map(centre);
      if (sommets.length > 1 && estTenue(sommets, innerWidth, innerHeight)) {
        sections.push({
          cle: this.cle(hote),
          sommets,
          liens: liensDesEtapes(sommets, innerHeight),
        });
      }
    }
    const haut = ({ sommets }: Demande): number => Math.min(...sommets.map(({ y }) => y));
    sections.sort((premiere, seconde) => haut(premiere) - haut(seconde));
    const survolee = reduit ? null : document.querySelector('.proj:hover, .formation:hover');
    const carte =
      survolee && ecranASurvol()
        ? [
            {
              cle: this.cle(survolee),
              sommets: sommetsDuContour(survolee.getBoundingClientRect()),
            },
          ]
        : [];
    return [...carte, ...sections];
  }

  private lireLeCiel(vol: PlaceEnVol | undefined): PlaceDansLEcran | undefined {
    if (vol) {
      return {
        figure: rangDeLaFigure(vol.constellation),
        section: vol.cle,
        boite: vol.boite,
        enVol: true,
      };
    }
    const fiche = document.querySelector<HTMLElement>('article[data-constellation]');
    if (fiche) {
      return {
        figure: rangDeLaFigure(fiche.dataset['constellation'] ?? ''),
        section: 'fiche',
        boite: boiteDeLaFiche(innerWidth, innerHeight, scrollY),
      };
    }
    const page = figureDeLaPage(this.router.url);
    const sections = [
      ...document.querySelectorAll('main router-outlet + * section:not(section section)'),
    ];
    const bande = sections.findIndex((section) => section.querySelector('.cta'));
    if (page === undefined || bande < 0) return undefined;
    const active = sectionActive(
      sections.map((section) => section.getBoundingClientRect().top),
      innerHeight / 2,
    );
    const cta = active === bande ? sections[bande].querySelector('.cta') : null;
    return {
      figure: figureDeLaSection(page, active, bande),
      section: `${page}·${active}`,
      boite: cta?.getBoundingClientRect() ?? {
        left: 0,
        top: 0,
        width: innerWidth,
        height: innerHeight,
      },
    };
  }

  private demarrer(): void {
    const toile = this.toile()?.nativeElement;
    if (!toile) return;
    const mouvement = matchMedia(REQUETE_MOUVEMENT_REDUIT);
    const { largeur, hauteur } = etendueDe(toile);
    const monde = creerLeMonde(largeur, hauteur, scrollY, hasard);
    const carte = ouvrirLaCarte(() => image(0));
    this.vues.cielDessine.set(carte !== null);
    if (!carte) return;
    let reduit = mouvement.matches;
    let boucle = 0;
    let precedent = 0;
    let repos = 0;

    const image = (secondes: number): void => {
      if (toile.clientWidth === 0 || toile.clientHeight === 0) return;
      const { largeur, hauteur } = etendueDe(toile);
      const demandes = this.lireLesFormes(reduit);
      monde.but.defile = scrollY;
      const vol = this.vols.place(innerWidth, innerHeight);
      monde.elan = vol ? Math.sin(Math.PI * vol.part) : 0;
      avancer(monde, demandes, this.lireLeCiel(vol), secondes, reduit);
      const echelle = densite();
      carte.preparer(
        { largeur, hauteur, densite: echelle },
        marquesDuMonde(monde, demandes, reduit),
        lireLesTextes(hauteur),
      );
      const nuits = [
        ...document.querySelectorAll<HTMLCanvasElement>('canvas.couche-de-nuit'),
      ].flatMap((couche) => {
        const bande = couche.getBoundingClientRect();
        return aLEcran(bande, innerHeight) ? [{ couche, bande }] : [];
      });
      const deJour = document.documentElement.dataset['fond'] === 'jour';
      if (nuits.length > 0 || !deJour) carte.peindre(NUIT);
      for (const { couche, bande } of nuits) {
        recopier(carte.toile, couche, {
          left: Math.round(bande.left * echelle),
          top: Math.round(bande.top * echelle),
          width: Math.round(bande.width * echelle),
          height: Math.round(bande.height * echelle),
        });
      }
      const couvert = !vol && nuits.some(({ bande }) => couvreLEcran(bande));
      if (!couvert && deJour) carte.peindre(JOUR);
      const { width, height } = carte.toile;
      recopier(couvert ? null : carte.toile, toile, { left: 0, top: 0, width, height });
    };
    const tourner = (instant: number): void => {
      boucle = requestAnimationFrame(tourner);
      if (instant < repos) return;
      const secondes = precedent ? Math.min((instant - precedent) / 1000, SECONDES_MAXIMALES) : 0;
      precedent = instant;
      const debut = performance.now();
      image(secondes);
      const fin = performance.now();
      const travail = fin - debut;
      repos =
        travail > TRAVAIL_SOUPLE ? fin + Math.min(travail * REPOS_PAR_TRAVAIL, REPOS_AU_PLUS) : 0;
    };
    const lancer = (): void => {
      if (reduit || document.hidden || boucle) return;
      precedent = 0;
      boucle = requestAnimationFrame(tourner);
    };
    const arreter = (): void => {
      cancelAnimationFrame(boucle);
      boucle = 0;
    };
    const poser = (): void => {
      if (reduit) image(0);
    };
    const suivre = (evenement: PointerEvent): void => {
      if (reduit) return;
      monde.pointeur = suivreLePointeur(monde.pointeur, evenement);
      if (evenement.pointerType === 'mouse') {
        monde.but.x = evenement.clientX / innerWidth - 0.5;
        monde.but.y = evenement.clientY / innerHeight - 0.5;
      }
      const onde = ondeDuPointeur(evenement);
      if (onde) monde.ondes.push(onde);
    };

    const ecoutes: [EventTarget, string, EventListener][] = [
      [
        window,
        'resize',
        () => {
          const { largeur, hauteur } = etendueDe(toile);
          agrandirLeMonde(monde, largeur, hauteur, hasard);
          poser();
        },
      ],
      [window, 'scroll', poser],
      [window, 'pointermove', suivre as EventListener],
      [window, 'pointerdown', suivre as EventListener],
      [window, 'pointerup', suivre as EventListener],
      [window, 'pointercancel', suivre as EventListener],
      [document.documentElement, 'pointerleave', () => (monde.pointeur = POINTEUR_INACTIF)],
      [document, 'visibilitychange', () => (document.hidden ? arreter() : lancer())],
      [
        mouvement,
        'change',
        () => {
          reduit = mouvement.matches;
          monde.pointeur = POINTEUR_INACTIF;
          monde.ondes = [];
          arreter();
          if (reduit) image(0);
          else lancer();
        },
      ],
    ];
    for (const [cible, type, ecoute] of ecoutes)
      cible.addEventListener(type, ecoute, { passive: true });
    const taille = new ResizeObserver(poser);
    taille.observe(document.documentElement);
    const navigations = this.router.events
      .pipe(filter((evenement) => evenement instanceof NavigationEnd))
      .subscribe(() => afterNextRender(poser, { injector: this.injector }));

    if (reduit) image(0);
    else lancer();

    this.destroyRef.onDestroy(() => {
      arreter();
      carte.liberer();
      for (const [cible, type, ecoute] of ecoutes) cible.removeEventListener(type, ecoute);
      taille.disconnect();
      navigations.unsubscribe();
    });
  }
}
