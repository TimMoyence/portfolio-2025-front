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
import { sommetsDuCiel } from '../cadre/constellation/ciel/ciel';
import type { Figure } from '../cadre/constellation/ciel/figures';
import { constellationDe, type NomDeConstellation } from './constellations';
import { estLevee, etoilePrincipale, hauteurSurBordeaux } from './horizon';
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
  readonly projet: ProjetDuCiel;
}

const CADRE = { left: 0, top: 0, width: 132, height: 84 };

const point = ({ x, y }: { readonly x: number; readonly y: number }): string =>
  `${x.toFixed(1)} ${y.toFixed(1)}`;

const dessinDe = (figure: Figure) => {
  const sommets = sommetsDuCiel(figure, CADRE);
  return {
    traits: figure.segments
      .map(([de, vers]) => `M${point(sommets[de])}L${point(sommets[vers])}`)
      .join(''),
    etoiles: sommets.map((sommet) => `M${point(sommet)}h0`).join(''),
    principale: `M${point(sommets[figure.etoiles.indexOf(etoilePrincipale(figure))])}h0`,
  };
};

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
  imports: [RouterLink],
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
  protected readonly vise = computed(() => this.visees().at(-1)?.projet);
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
    effect(() => {
      const constellation = this.vols.aReprendre();
      if (constellation && this.vue())
        afterNextRender(() => this.reprendre(constellation), { injector: this.injector });
    });
  }

  protected viser(geste: Visee['geste'], projet?: ProjetDuCiel): void {
    this.visees.update((visees) => [
      ...visees.filter((visee) => visee.geste !== geste),
      ...(projet ? [{ geste, projet }] : []),
    ]);
  }

  protected viserAuClavier({ target }: FocusEvent, projet: ProjetDuCiel): void {
    if (target instanceof Element && target.matches(':focus-visible'))
      this.viser('clavier', projet);
  }

  private reprendre(constellation: NomDeConstellation): void {
    this.hote
      .querySelector(`[data-constellation="${constellation}"]`)
      ?.closest('a')
      ?.focus({ preventScroll: true });
    this.vols.aReprendre.set(undefined);
  }
}
