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
import { VosChiffresComponent } from '../contenus/vos-chiffres.component';
import { EtapeDirective } from '../etapes/etape.directive';
import { type Etape, etapesDe, fragmentDeLEtape } from '../etapes/etapes';
import { RepereComponent } from '../etapes/repere.component';
import { suivreLesEtapes } from '../etapes/suivre-les-etapes';
import type { SourceDatee } from '../formation.model';
import { BilanDesHypothesesComponent } from '../bilan/bilan-des-hypotheses.component';
import type { Decisions, Hypothese, Passages } from '../hypotheses/hypothese.model';
import { HypothesesComponent } from '../hypotheses/hypotheses.component';
import { SchemaComponent } from '../hypotheses/schema/schema.component';
import { BarresDesNotesPipe } from './barres-des-notes.pipe';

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
    BarresDesNotesPipe,
    BilanDesHypothesesComponent,
    DateDuSitePipe,
    EtapeDirective,
    NgTemplateOutlet,
    NoteDuSitePipe,
    HypothesesComponent,
    RepereComponent,
    RouterLink,
    SchemaComponent,
    VosChiffresComponent,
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
  protected readonly minutes = computed(() => formationEnLigne(this.slug()).dureeEnMinutes);
  protected readonly refaireOuvert = linkedSignal({ source: this.slug, computation: () => false });
  protected readonly refaireFini = linkedSignal({ source: this.slug, computation: () => false });
  protected readonly passages = linkedSignal<SlugDeFormation, Passages>({
    source: this.slug,
    computation: () => ({}),
  });
  protected readonly decisions = linkedSignal<SlugDeFormation, Decisions>({
    source: this.slug,
    computation: () => ({}),
  });

  protected readonly etapes = computed(() => etapesDe(this.contenu()));
  protected readonly affichee = suivreLesEtapes(computed(() => this.etapes().length));
  protected readonly courante = computed(() => this.affichee() ?? 1);
  protected readonly faite = computed(() => this.estFaite(this.etapes()[this.courante() - 1]));
  protected readonly fragment = fragmentDeLEtape;

  protected numeroDe(genre: Etape['genre']): number {
    return this.etapes().findIndex((etape) => etape.genre === genre) + 1;
  }

  private estFaite({ genre, pratique = '' }: Etape): boolean {
    switch (genre) {
      case 'hypothese':
        return pratique in this.passages();
      case 'atelier':
        return this.refaireOuvert();
      case 'refaire':
        return this.refaireFini();
      default:
        return true;
    }
  }

  protected copier(texte: string): void {
    this.pressePapiers.copier(texte);
  }

  protected libelleDeCopie(texte: string): string {
    return this.pressePapiers.libelle(texte, LIBELLES_DE_COPIE);
  }
}
