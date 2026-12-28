import { booleanAttribute, ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { constellationDe } from '../../../components/atlas/constellations';
import { figureDeLaPage } from '../../../components/cadre/constellation/ciel/ciel';
import { CoucheDeNuitComponent } from '../../../components/cadre/couche-de-nuit/couche-de-nuit.component';

export interface AsiliHeroMetaRow {
  readonly key: string;
  readonly value: string;
}

export interface MorceauDeTitre {
  readonly texte: string;
  readonly accent?: true;
  readonly aLaLigne?: true;
}

@Component({
  selector: 'app-asili-hero',
  standalone: true,
  imports: [CoucheDeNuitComponent],
  templateUrl: './asili-hero.component.html',
  styleUrls: ['./asili-hero.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsiliHeroComponent {
  readonly titre = input<readonly MorceauDeTitre[]>([]);

  readonly kicker = input<string | null>(null);

  readonly lead = input<string | null>(null);

  readonly courte = input(false, { transform: booleanAttribute });

  readonly metaRows = input<readonly AsiliHeroMetaRow[]>([]);

  private readonly figure = figureDeLaPage(inject(Router).url);

  protected readonly constellation = this.figure && constellationDe(this.figure).nom;
}
