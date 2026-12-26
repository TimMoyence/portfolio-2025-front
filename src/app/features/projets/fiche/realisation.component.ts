import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { constellationDe, dessinDe } from '../../../shared/components/atlas/constellations';
import { VolDuCiel } from '../../../shared/components/atlas/vol';
import { AtlanticbikeDemoComponent } from '../demos/atlanticbike-demo.component';
import { ChaisDemoComponent } from '../demos/chais-demo.component';
import { MariaDemoComponent } from '../demos/maria-demo.component';
import { MusaiumDemoComponent } from '../demos/musaium/musaium-demo.component';
import { ZenfirstDemoComponent } from '../demos/zenfirst-demo.component';
import {
  cheminDeLaFiche,
  familleDeLaRealisation,
  realisationDuSlug,
  realisationSuivante,
  tientEnGrand,
  variantesDeLaCapture,
  vignetteDeLaRealisation,
} from '../realisations.data';
import { VuesDuProjetComponent } from './vues/vues-du-projet.component';

@Component({
  selector: 'app-realisation',
  standalone: true,
  imports: [
    RouterLink,
    AtlanticbikeDemoComponent,
    ChaisDemoComponent,
    MariaDemoComponent,
    MusaiumDemoComponent,
    VuesDuProjetComponent,
    ZenfirstDemoComponent,
  ],
  templateUrl: './realisation.component.html',
  styleUrl: './realisation.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RealisationComponent {
  readonly slug = input<string>();

  protected readonly realisation = computed(() => realisationDuSlug(this.slug()));

  protected readonly famille = computed(() => {
    const realisation = this.realisation();
    return realisation ? familleDeLaRealisation(realisation) : undefined;
  });

  protected readonly suivante = computed(() => {
    const realisation = this.realisation();
    if (!realisation) return undefined;
    const { slug, titre, constellation } = realisationSuivante(realisation);
    const { figure, nom } = constellationDe(constellation);
    return { titre, nom, lien: `/${cheminDeLaFiche(slug)}`, dessin: dessinDe(figure) };
  });

  protected readonly vignette = vignetteDeLaRealisation;
  protected readonly variantes = variantesDeLaCapture;
  protected readonly enGrand = tientEnGrand;

  private readonly titre = viewChild<ElementRef<HTMLElement>>('titre');

  constructor() {
    const vols = inject(VolDuCiel);
    if (!vols.vientDOuvrir()) return;
    afterNextRender(() => {
      this.titre()?.nativeElement.focus({ preventScroll: true });
      vols.ouverte();
    });
  }
}
