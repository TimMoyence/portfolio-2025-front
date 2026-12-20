import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  dureeDeLaFormation,
  formationEnLigne,
  type SlugDeFormation,
} from '../../../core/config/formations-en-ligne';
import { DateDuSitePipe } from '../../../shared/pipes/date-du-site.pipe';
import { NoteDuSitePipe } from '../../../shared/pipes/note-du-site.pipe';
import { PressePapiersService } from '../../../shared/services/presse-papiers.service';
import { AtelierComponent } from './atelier/atelier.component';
import { CONTENUS } from './contenus/contenus';

const LIBELLES_DE_COPIE = {
  repos: $localize`:@@formation.methode.copier:Copier la méthode`,
  copie: $localize`:@@formation.methode.copiee:Méthode copiée`,
};

@Component({
  selector: 'app-formation-en-ligne',
  standalone: true,
  imports: [AtelierComponent, DateDuSitePipe, NoteDuSitePipe, RouterLink],
  providers: [PressePapiersService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './formation-en-ligne.component.html',
  styleUrl: './formation-en-ligne.component.scss',
})
export class FormationEnLigneComponent {
  readonly slug = input.required<SlugDeFormation>();

  private readonly pressePapiers = inject(PressePapiersService);

  protected readonly contenu = computed(() => CONTENUS[this.slug()]);
  protected readonly relueLe = computed(() => formationEnLigne(this.slug()).relueLe);
  protected readonly duree = computed(() => dureeDeLaFormation(this.slug()));

  protected copier(texte: string): void {
    this.pressePapiers.copier(texte);
  }

  protected libelleDeCopie(texte: string): string {
    return this.pressePapiers.libelle(texte, LIBELLES_DE_COPIE);
  }
}
