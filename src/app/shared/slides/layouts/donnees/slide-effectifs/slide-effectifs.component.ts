import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { enFrancais } from '../../../../../../cours/runtime/core/texte/typographie';
import { DonneesDeFigureComponent } from '../../../donnees-de-figure/donnees-de-figure.component';
import { generateurDIdentifiants } from '../../identifiant-de-description';

export interface GroupeDEffectifs {
  readonly label: string;
  readonly size: number;
  readonly marked?: { readonly label: string; readonly size: number };
}

interface GroupeDessine {
  readonly groupe: GroupeDEffectifs;
  readonly points: readonly boolean[];
}

const PETIT_EFFECTIF = 50;
const COLONNES_D_UN_PETIT_EFFECTIF = 10;
const COLONNES_D_UN_GRAND_EFFECTIF = 20;

const prochainIdentifiantDeDescription = generateurDIdentifiants('slide-effectifs');

@Component({
  selector: 'app-slide-effectifs',
  standalone: true,
  imports: [DonneesDeFigureComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './slide-effectifs.component.html',
  styleUrl: './slide-effectifs.component.scss',
})
export class SlideEffectifsComponent {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly subtitle = input<string>('');
  readonly groups = input.required<readonly GroupeDEffectifs[]>();
  readonly total = input<number | undefined>(undefined);
  readonly reading = input<string>('');
  readonly source = input<string>('');

  protected readonly idDescription = prochainIdentifiantDeDescription();
  protected readonly formater = enFrancais;

  protected readonly dessines = computed<readonly GroupeDessine[]>(() =>
    this.groups().map((groupe) => ({
      groupe,
      points: Array.from({ length: groupe.size }, (_, rang) => rang < (groupe.marked?.size ?? 0)),
    })),
  );

  protected readonly colonnes = computed(() =>
    this.groups().every(({ size }) => size <= PETIT_EFFECTIF)
      ? COLONNES_D_UN_PETIT_EFFECTIF
      : COLONNES_D_UN_GRAND_EFFECTIF,
  );
}
