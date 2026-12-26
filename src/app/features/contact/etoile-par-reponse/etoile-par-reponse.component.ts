import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const PETITE_OURSE = [
  { x: 50, y: 79 },
  { x: 23, y: 52 },
  { x: 79, y: 15 },
  { x: 96, y: 44 },
  { x: 155, y: 29 },
  { x: 208, y: 47 },
  { x: 249, y: 71 },
] as const;

const TRAITS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [3, 4],
  [4, 5],
  [5, 6],
] as const;

@Component({
  selector: 'app-etoile-par-reponse',
  standalone: true,
  template: `
    <svg viewBox="-20 -8 312 112" aria-hidden="true">
      @for (trait of traits(); track $index) {
        <line
          [class.allumee]="trait.allumee"
          [attr.x1]="trait.de.x"
          [attr.y1]="trait.de.y"
          [attr.x2]="trait.vers.x"
          [attr.y2]="trait.vers.y"
        />
      }
      @for (etoile of etoiles(); track $index) {
        <circle
          [class.polaire]="$last"
          [attr.cx]="etoile.x"
          [attr.cy]="etoile.y"
          [attr.data-allumee]="etoile.allumee ? 'oui' : 'non'"
          r="4"
        />
      }
    </svg>
    @if (envoiPossible()) {
      <p i18n="@@contactCielComplet">Votre Petite Ourse est complète&nbsp;: vous pouvez envoyer.</p>
    } @else {
      <p i18n="@@contactCielConsigne">Chaque réponse allume une étoile de la Petite Ourse.</p>
    }
  `,
  styleUrl: './etoile-par-reponse.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtoileParReponseComponent {
  readonly reponses = input.required<readonly boolean[]>();
  readonly envoiPossible = input.required<boolean>();

  protected readonly etoiles = computed(() =>
    PETITE_OURSE.map((place, rang) => ({ ...place, allumee: this.reponses()[rang] ?? false })),
  );

  protected readonly traits = computed(() =>
    TRAITS.map(([de, vers]) => {
      const etoiles = this.etoiles();
      return {
        de: etoiles[de],
        vers: etoiles[vers],
        allumee: etoiles[de].allumee && etoiles[vers].allumee,
      };
    }),
  );
}
