import { NgTemplateOutlet } from '@angular/common';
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
import type { SourceDatee } from './formation.model';
import type { Pari } from './paris/pari.model';
import { ParisComponent } from './paris/paris.component';
import { NIVEAUX } from './publics';

const LIBELLES_DE_COPIE = {
  repos: $localize`:@@formation.methode.copier:Copier la méthode`,
  copie: $localize`:@@formation.methode.copiee:Méthode copiée`,
};

const etudesDesParis = (paris: readonly Pari[]): readonly SourceDatee[] => [
  ...new Map(
    paris
      .flatMap(({ preuves }) => preuves)
      .map(({ etude: { titre, lien, date } }) => [
        lien,
        { titre, lien, date, nature: 'publie' } as const,
      ]),
  ).values(),
];

@Component({
  selector: 'app-formation-en-ligne',
  standalone: true,
  imports: [
    AtelierComponent,
    DateDuSitePipe,
    NgTemplateOutlet,
    NoteDuSitePipe,
    ParisComponent,
    RouterLink,
  ],
  providers: [PressePapiersService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './formation-en-ligne.component.html',
  styleUrl: './formation-en-ligne.component.scss',
})
export class FormationEnLigneComponent {
  readonly slug = input.required<SlugDeFormation>();

  private readonly pressePapiers = inject(PressePapiersService);

  protected readonly contenu = computed(() => CONTENUS[this.slug()]);
  protected readonly niveaux = computed(() =>
    NIVEAUX.some(({ slug }) => slug === this.slug()) ? NIVEAUX : [],
  );
  protected readonly sources = computed(() => {
    const { sources, paris } = this.contenu();
    return sources ?? etudesDesParis(paris);
  });
  protected readonly relueLe = computed(() => formationEnLigne(this.slug()).relueLe);
  protected readonly duree = computed(() => dureeDeLaFormation(this.slug()));

  protected copier(texte: string): void {
    this.pressePapiers.copier(texte);
  }

  protected libelleDeCopie(texte: string): string {
    return this.pressePapiers.libelle(texte, LIBELLES_DE_COPIE);
  }
}
