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
  familleDeLaRealisation,
  realisationDuSlug,
  tientEnGrand,
  variantesDeLaCapture,
} from '../realisations.data';
import { RondeDesProjetsComponent } from './ronde/ronde-des-projets.component';
import { VuesDuProjetComponent } from './vues/vues-du-projet.component';

@Component({
  selector: 'app-realisation',
  standalone: true,
  imports: [RouterLink, AsiliHeroComponent, VuesDuProjetComponent, RondeDesProjetsComponent],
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

  protected readonly variantes = variantesDeLaCapture;
  protected readonly enGrand = tientEnGrand;

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const router = inject(Router);
    const navigation = router.getCurrentNavigation();
    const deFicheEnFiche =
      router.navigated &&
      navigation?.trigger === 'imperative' &&
      navigation.extras.state?.['deFicheEnFiche'] === true;
    if (!deFicheEnFiche) return;
    afterNextRender(() => this.annoncerLeTitre());
  }

  protected remonter(): void {
    scrollTo({ top: 0, behavior: 'instant' });
    this.annoncerLeTitre();
  }

  private annoncerLeTitre(): void {
    this.hote.querySelector('h1')?.focus({ preventScroll: true });
  }
}
