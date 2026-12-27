import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { enFrancais } from '../../../../../../../cours/runtime/core/texte/typographie';
import { arrondir, position } from '../../../axe-gradue';
import { marqueurDeSerie, type MarqueurDeSerie } from '../marqueur-de-serie';
import type { SlideChartSeries } from '../slide-chart.component';

interface PartEmpilee {
  readonly serie: SlideChartSeries;
  readonly marqueur: MarqueurDeSerie;
  readonly hauteur: number;
  readonly libelle: string;
}

interface BarreEmpilee {
  readonly libelle: string;
  readonly total: string;
  readonly proportion: number;
  readonly parts: readonly PartEmpilee[];
}

@Component({
  selector: 'app-barres-empilees',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './barres-empilees.component.html',
  styleUrl: './barres-empilees.component.scss',
})
export class BarresEmpileesComponent {
  readonly labels = input.required<readonly string[]>();
  readonly series = input.required<readonly SlideChartSeries[]>();

  protected readonly barres = computed<readonly BarreEmpilee[]>(() => {
    const totaux = this.labels().map((_, index) =>
      arrondir(this.series().reduce((total, { values }) => total + (values[index] ?? 0), 0)),
    );
    const sommet = Math.max(...totaux);
    return this.labels().map((libelle, index) => ({
      libelle,
      total: enFrancais(totaux[index]),
      proportion: totaux[index] / sommet,
      parts: this.series()
        .map((serie, rang) => ({
          serie,
          marqueur: marqueurDeSerie(rang),
          hauteur: position(serie.values[index] ?? 0, [0, totaux[index]]),
          libelle: enFrancais(serie.values[index]),
        }))
        .filter(({ hauteur }) => hauteur > 0)
        .reverse(),
    }));
  });
}
