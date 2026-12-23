import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { sommetsDuCiel } from '../cadre/constellation/ciel/ciel';
import type { Figure } from '../cadre/constellation/ciel/figures';
import { constellationDe, type NomDeConstellation } from './constellations';
import { estLevee, etoilePrincipale, hauteurSurBordeaux } from './horizon';
import { VueDesRealisations } from './vue-des-realisations';

export interface FamilleDuCiel {
  readonly titre: string;
  readonly projets: readonly {
    readonly slug: string;
    readonly titre: string;
    readonly lien: string;
    readonly constellation: NomDeConstellation;
  }[];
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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtlasComponent {
  readonly familles = input.required<readonly FamilleDuCiel[]>();

  private readonly instant = signal<Date | undefined>(undefined);
  private readonly vues = inject(VueDesRealisations);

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

  constructor() {
    afterNextRender(() => this.instant.set(new Date()));
  }
}
