import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

export interface MorceauDeTitre {
  readonly texte: string;
  readonly accent?: true;
  readonly aLaLigne?: true;
}

const SIGNES_D_UN_GRAND_TITRE = 22;

@Component({
  selector: 'app-asili-hero',
  standalone: true,
  templateUrl: './asili-hero.component.html',
  styleUrls: ['./asili-hero.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsiliHeroComponent {
  readonly titre = input.required<readonly MorceauDeTitre[]>();

  readonly lead = input<string | null>(null);

  readonly courte = input(false, { transform: booleanAttribute });

  readonly sobre = input(false, { transform: booleanAttribute });

  protected readonly longue = computed(
    () =>
      this.titre()
        .map(({ texte }) => texte)
        .join('').length > SIGNES_D_UN_GRAND_TITRE,
  );
}
