import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AsiliHeroComponent } from '../../../shared/sections';
import {
  cheminDeLaFiche,
  familleDeLaRealisation,
  realisationDuSlug,
  realisationSuivante,
  tientEnGrand,
  variantesDeLaCapture,
} from '../realisations.data';
import { VuesDuProjetComponent } from './vues/vues-du-projet.component';

@Component({
  selector: 'app-realisation',
  standalone: true,
  imports: [RouterLink, AsiliHeroComponent, VuesDuProjetComponent],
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
    const { slug, titre } = realisationSuivante(realisation);
    return { titre, lien: `/${cheminDeLaFiche(slug)}` };
  });

  protected readonly variantes = variantesDeLaCapture;
  protected readonly enGrand = tientEnGrand;

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const router = inject(Router);
    const navigation = router.getCurrentNavigation();
    const deFicheEnFiche =
      router.navigated &&
      navigation?.trigger === 'imperative' &&
      navigation.extras.state?.['deFicheEnFiche'] === true;
    if (!deFicheEnFiche) return;
    afterNextRender(() => {
      hote.querySelector('h1')?.focus({ preventScroll: true });
    });
  }
}
