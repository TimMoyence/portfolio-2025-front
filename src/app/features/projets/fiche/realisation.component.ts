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
import { VolDuCiel } from '../../../shared/components/atlas/vol';
import {
  familleDeLaRealisation,
  realisationDuSlug,
  vignetteDeLaRealisation,
} from '../realisations.data';

@Component({
  selector: 'app-realisation',
  standalone: true,
  imports: [RouterLink],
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

  protected readonly vignette = vignetteDeLaRealisation;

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
