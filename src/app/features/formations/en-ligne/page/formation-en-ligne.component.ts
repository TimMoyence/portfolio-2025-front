import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  dureeDeLaFormation,
  formationEnLigne,
  type SlugDeFormation,
  slugDuRefaire,
} from '../../../../core/config/formations/formations-en-ligne';
import { DateDuSitePipe } from '../../../../shared/pipes/date-du-site.pipe';
import { NoteDuSitePipe } from '../../../../shared/pipes/note-du-site.pipe';
import { PressePapiersService } from '../../../../shared/services/presse-papiers.service';
import { AtelierComponent } from '../atelier/atelier.component';
import { CONTENUS } from '../contenus/contenus';
import type { SourceDatee } from '../formation.model';
import type { Hypothese } from '../hypotheses/hypothese.model';
import { HypothesesComponent } from '../hypotheses/hypotheses.component';

const LIBELLES_DE_COPIE = {
  repos: $localize`:@@formation.methode.copier:Copier la méthode`,
  copie: $localize`:@@formation.methode.copiee:Méthode copiée`,
};

const etudesDesHypotheses = (hypotheses: readonly Hypothese[]): readonly SourceDatee[] => [
  ...new Map(
    hypotheses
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
    HypothesesComponent,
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
  protected readonly sources = computed(() => {
    const { sources, hypotheses } = this.contenu();
    return sources ?? etudesDesHypotheses(hypotheses);
  });
  protected readonly relueLe = computed(() => formationEnLigne(this.slug()).relueLe);
  protected readonly duree = computed(() => dureeDeLaFormation(this.slug()));
  protected readonly slugDuRefaire = computed(() => slugDuRefaire(this.slug()));
  protected readonly refaireOuvert = linkedSignal({ source: this.slug, computation: () => false });

  protected copier(texte: string): void {
    this.pressePapiers.copier(texte);
  }

  protected libelleDeCopie(texte: string): string {
    return this.pressePapiers.libelle(texte, LIBELLES_DE_COPIE);
  }
}
