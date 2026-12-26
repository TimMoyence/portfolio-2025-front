import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { ImagePrioritaireDirective } from '../../../slides/layouts/image-prioritaire.directive';
import { AsiliEnTeteDirective, LIENS_ASILI } from '../../asili-en-tete.directive';

interface AsiliProjectTag {
  readonly label: string;
  readonly prod: boolean;
}

export interface AsiliProject {
  readonly title: string;
  readonly desc: string;
  readonly tags: readonly AsiliProjectTag[];
  readonly image: string;
  readonly srcset: string;
  readonly imageAlt: string;
  readonly href: string;
  readonly vignette: string;
}

export const LARGEUR_DU_CONTENEUR = 'min(100vw, 1280px) - 2 * clamp(20px, 5vw, 72px)';

export const PLEINE_LARGEUR_SUR_TABLETTE = `(max-width: 860px) calc(${LARGEUR_DU_CONTENEUR})`;

const CADRE_DE_LA_VIGNETTE = {
  width: 800,
  height: 500,
  sizes: `${PLEINE_LARGEUR_SUR_TABLETTE}, calc((${LARGEUR_DU_CONTENEUR} - 44px) / 3)`,
} as const;

const SIZES_D_UNE_LIGNE = `${PLEINE_LARGEUR_SUR_TABLETTE}, calc((${LARGEUR_DU_CONTENEUR}) * 7 / 12)`;

const SIZES_D_UNE_MOITIE = `${PLEINE_LARGEUR_SUR_TABLETTE}, calc((${LARGEUR_DU_CONTENEUR}) / 2)`;

@Component({
  selector: 'app-asili-projects-grid',
  standalone: true,
  imports: [LIENS_ASILI, ImagePrioritaireDirective],
  templateUrl: './asili-projects-grid.component.html',
  styleUrls: ['./asili-projects-grid.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsiliProjectsGridComponent extends AsiliEnTeteDirective {
  readonly projects = input.required<readonly AsiliProject[]>();

  readonly enListe = input(false, { transform: booleanAttribute });

  readonly enLignes = input(false, { transform: booleanAttribute });

  readonly enTeteDePage = input(false);

  protected readonly cadre = CADRE_DE_LA_VIGNETTE;

  protected readonly seule = computed(() => this.projects().length === 1);

  private readonly debutDesMoities = computed(() => {
    const nombre = this.projects().length;
    return nombre % 3 === 2 ? nombre - 2 : nombre;
  });

  protected enMoitie(rang: number): boolean {
    return rang >= this.debutDesMoities();
  }

  protected sizes(rang: number): string {
    if (this.enLignes()) return SIZES_D_UNE_LIGNE;
    return this.seule() || this.enMoitie(rang) ? SIZES_D_UNE_MOITIE : CADRE_DE_LA_VIGNETTE.sizes;
  }
}
