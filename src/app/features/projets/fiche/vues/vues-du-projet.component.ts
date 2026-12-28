import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { INTERIEURS, type VueDuProjet } from './vues.data';

const TAILLES: Readonly<Record<VueDuProjet['format'], string>> = {
  ecran: '(max-width: 860px) 90vw, 56vw',
  telephone: '(max-width: 860px) 42vw, 300px',
};

@Component({
  selector: 'app-vues-du-projet',
  standalone: true,
  templateUrl: './vues-du-projet.component.html',
  styleUrl: './vues-du-projet.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VuesDuProjetComponent {
  readonly slug = input.required<string>();

  protected readonly interieur = computed(() => {
    const interieur = INTERIEURS[this.slug()];
    if (!interieur) return undefined;
    return {
      teinte: interieur.teinte,
      vues: interieur.vues.map(({ dossier, format, largeurs, description, legende }) => ({
        format,
        description,
        legende,
        src: `${dossier}/${largeurs.at(-1)}.webp`,
        srcset: largeurs.map((largeur) => `${dossier}/${largeur}.webp ${largeur}w`).join(', '),
        sizes: TAILLES[format],
      })),
    };
  });
}
