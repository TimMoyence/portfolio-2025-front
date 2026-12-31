import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface ProjetDeLaListe {
  readonly titre: string;
  readonly description: string;
  readonly etiquettes: readonly string[];
  readonly image: string;
  readonly srcset: string;
  readonly lien: string;
}

@Component({
  selector: 'app-liste-de-projets',
  standalone: true,
  imports: [RouterLink],
  template: `
    <ul>
      @for (projet of projets(); track projet.lien) {
        <li>
          <a [routerLink]="projet.lien">
            <h3>{{ projet.titre }}</h3>
            <div class="texte">
              <p>{{ projet.description }}</p>
              <p class="etiquettes">{{ projet.etiquettes.join(' · ') }}</p>
            </div>
            <img
              alt=""
              [srcset]="projet.srcset"
              [src]="projet.image"
              sizes="(max-width: 860px) 90vw, min(29vw, 440px)"
              width="1600"
              height="1000"
              loading="lazy"
              decoding="async"
            />
          </a>
        </li>
      }
    </ul>
  `,
  styleUrl: './liste-de-projets.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListeDeProjetsComponent {
  readonly projets = input.required<readonly ProjetDeLaListe[]>();
}
