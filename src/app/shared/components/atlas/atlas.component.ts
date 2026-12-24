import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  LOCALE_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToitsDeBordeauxComponent } from '../cadre/toits-de-bordeaux/toits-de-bordeaux.component';
import { constellationDe, dessinDe, type NomDeConstellation } from './constellations';
import {
  type PlaceDansLeCiel,
  estLevee,
  etoilePrincipale,
  hauteurSurBordeaux,
  rangerLeCiel,
} from './horizon';
import { VolDuCiel } from './vol';
import { VueDesRealisations } from './vue-des-realisations';

export interface ProjetDuCiel {
  readonly slug: string;
  readonly titre: string;
  readonly lien: string;
  readonly constellation: NomDeConstellation;
  readonly taille: 'grande' | 'moyenne' | 'petite';
  readonly metier: string;
  readonly vignette: string;
}

export interface FamilleDuCiel {
  readonly titre: string;
  readonly projets: readonly ProjetDuCiel[];
}

interface Visee {
  readonly geste: 'souris' | 'clavier';
  readonly slug: string;
  readonly cible: Element;
}

const PLACE_DE_L_APERCU = 220;
const ETENDUES = { grande: 6, moyenne: 4, petite: 3 };
const ETENDUE_DE_L_INVITATION = 6;

const heureDeBordeaux = (instant: Date, langue: string) => {
  const morceaux = new Intl.DateTimeFormat(langue, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Europe/Paris',
  }).formatToParts(instant);
  const de = (type: 'hour' | 'minute') => morceaux.find((morceau) => morceau.type === type)?.value;
  return { heures: Number(de('hour')), minutes: de('minute') };
};

const phraseDe = (etoile: string, levee: boolean): string =>
  levee
    ? $localize`:@@atlasEtoileLevee:${etoile}:etoile:, levée sur Bordeaux`
    : $localize`:@@atlasEtoileCouchee:${etoile}:etoile:, sous l’horizon de Bordeaux`;

@Component({
  selector: 'app-atlas',
  standalone: true,
  imports: [RouterLink, ToitsDeBordeauxComponent],
  templateUrl: './atlas.component.html',
  styleUrl: './atlas.component.scss',
  host: { '[class.en-attente]': 'vue() === undefined' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtlasComponent {
  readonly familles = input.required<readonly FamilleDuCiel[]>();

  private readonly instant = signal<Date | undefined>(undefined);
  private readonly langue = inject(LOCALE_ID);
  private readonly visees = signal<readonly Visee[]>([]);
  private readonly vues = inject(VueDesRealisations);
  private readonly vols = inject(VolDuCiel);
  private readonly injector = inject(Injector);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly accueil = this.vols.accueil;
  protected readonly vue = computed(() => (this.instant() ? this.vues.vue() : undefined));

  private readonly dessins = computed(() =>
    this.familles().map(({ titre, projets }) => ({
      titre,
      projets: projets.map((projet) => {
        const { figure, nom, etoile } = constellationDe(projet.constellation);
        return {
          ...projet,
          etoile,
          principale: etoilePrincipale(figure),
          dessin: dessinDe(figure),
          nomLu: `${projet.titre}, ${nom}`,
        };
      }),
    })),
  );

  protected readonly ciel = computed(() => {
    const instant = this.instant();
    return this.dessins().map(({ titre, projets }) => ({
      titre,
      projets: projets.map((projet) => {
        if (!instant) return { ...projet, couchee: false, altitude: 0, phrase: '' };
        const hauteur = hauteurSurBordeaux(projet.principale, instant);
        const levee = estLevee(hauteur);
        return {
          ...projet,
          couchee: !levee,
          altitude: hauteur / 90,
          phrase: phraseDe(projet.etoile, levee),
        };
      }),
    }));
  });

  protected readonly apercuDessous = signal(false);
  protected readonly vise = computed(() => {
    if (this.vue() !== 'ciel') return undefined;
    const slug = this.visees().at(-1)?.slug;
    return this.ciel()
      .flatMap((famille) => famille.projets)
      .find((projet) => projet.slug === slug);
  });

  protected readonly carte = computed(() => {
    const projets = this.ciel().flatMap((famille) => famille.projets);
    const levees = projets.filter(({ couchee }) => !couchee);
    const couchees = projets.filter(({ couchee }) => couchee);
    const haut = rangerLeCiel(
      [...levees.map(({ taille }) => ETENDUES[taille]), ETENDUE_DE_L_INVITATION],
      { premierRang: 2, rangeesReduites: 2 },
    );
    const bas = rangerLeCiel(
      couchees.map(({ taille }) => ETENDUES[taille]),
      { premierRang: haut.rangSuivant + 1, rangeesReduites: 0 },
    );
    const places = [...haut.places.slice(0, -1), ...bas.places];
    return {
      places: new Map<string, PlaceDansLeCiel>(
        [...levees, ...couchees].map(({ slug }, rang) => [slug, places[rang]]),
      ),
      invitation: haut.places[levees.length],
      horizon: haut.rangSuivant,
    };
  });

  protected readonly releve = computed(() => {
    const instant = this.instant();
    if (!instant) return undefined;
    const projets = this.ciel().flatMap((famille) => famille.projets);
    const couchees = projets.filter(({ couchee }) => couchee).length;
    return {
      ...heureDeBordeaux(instant, this.langue),
      levees: projets.length - couchees,
      couchees,
    };
  });

  constructor() {
    afterNextRender(() => this.instant.set(new Date()));
    effect((nettoyer) => {
      if (!this.vise()) return;
      const suivre = (): void => this.orienterLApercu();
      addEventListener('scroll', suivre, { passive: true });
      nettoyer(() => removeEventListener('scroll', suivre));
    });
    effect(() => {
      const constellation = this.vols.aReprendre();
      if (constellation && this.vue())
        afterNextRender(() => this.reprendre(constellation), { injector: this.injector });
    });
  }

  protected bordDe(place?: PlaceDansLeCiel): 'gauche' | 'droite' | undefined {
    if (!place) return undefined;
    if (place.colonne < 4) return 'gauche';
    return place.colonne + place.etendue > 21 ? 'droite' : undefined;
  }

  protected viser(
    geste: Visee['geste'],
    { slug }: ProjetDuCiel,
    { target }: MouseEvent | FocusEvent,
  ): void {
    if (!(target instanceof Element)) return;
    if (geste === 'clavier' && !target.matches(':focus-visible')) return;
    this.quitter(geste);
    this.visees.update((visees) => [...visees, { geste, slug, cible: target }]);
    this.orienterLApercu();
    requestAnimationFrame(() => this.orienterLApercu());
  }

  protected quitter(geste: Visee['geste']): void {
    this.visees.update((visees) => visees.filter((visee) => visee.geste !== geste));
    this.orienterLApercu();
  }

  private orienterLApercu(): void {
    const cible = this.visees().at(-1)?.cible;
    if (cible) this.apercuDessous.set(cible.getBoundingClientRect().top < PLACE_DE_L_APERCU);
  }

  private reprendre(constellation: NomDeConstellation): void {
    this.hote
      .querySelector(`[data-constellation="${constellation}"]`)
      ?.closest('a')
      ?.focus({ preventScroll: true });
    this.vols.aReprendre.set(undefined);
  }
}
