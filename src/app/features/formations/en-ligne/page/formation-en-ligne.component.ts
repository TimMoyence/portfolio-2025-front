import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { CasRefaitRequestDto } from '../../../../../../contrat/types.gen';
import {
  dureeDeLaFormation,
  cheminDeLaFormation,
  formationEnLigne,
  formationSuivante,
  type SlugDeFormation,
  slugDuRefaire,
} from '../../../../core/config/formations/formations-en-ligne';
import { ATELIER_PORT } from '../../../../core/ports/atelier.port';
import { DateDuSitePipe } from '../../../../shared/pipes/date-du-site.pipe';
import { NoteDuSitePipe } from '../../../../shared/pipes/note-du-site.pipe';
import { PressePapiersService } from '../../../../shared/services/presse-papiers.service';
import { AtelierComponent } from '../atelier/atelier.component';
import { BilanComponent } from '../bilan/bilan.component';
import { CONTENUS } from '../contenus/contenus';
import { autresPublics, TITRES } from '../contenus/titres';
import { VosChiffresComponent } from '../contenus/vos-chiffres.component';
import { EtapeDirective } from '../etapes/etape.directive';
import { type Etape, etapesDe, fragmentDeLEtape } from '../etapes/etapes';
import { RepereComponent } from '../etapes/repere.component';
import { suivreLesEtapes } from '../etapes/suivre-les-etapes';
import type { SourceDatee } from '../formation.model';
import type { Hypothese } from '../hypotheses/hypothese.model';
import { HypothesesComponent } from '../hypotheses/hypotheses.component';
import { SchemaComponent } from '../hypotheses/schema/schema.component';
import {
  type AtelierDeLaFormation,
  effacerLeProgres,
  type EtatsDesCriteres,
  garderLeProgres,
  type Lecture,
  lireLeProgres,
  type Progres,
} from '../reprise/progres';
import { suivreLeProgres } from '../reprise/suivre-le-progres';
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
    BilanComponent,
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
  private readonly routeur = inject(Router);
  private readonly ateliers = inject(ATELIER_PORT);

  protected readonly lecture = linkedSignal<Lecture>(() => ({
    slug: this.slug(),
    contenu: CONTENUS[this.slug()],
    passe: 1,
  }));
  protected readonly contenu = computed(() => this.lecture().contenu);
  protected readonly sources = computed(() => {
    const { sources, hypotheses } = this.contenu();
    return sources ?? etudesDesHypotheses(hypotheses);
  });
  protected readonly relueLe = computed(() => formationEnLigne(this.slug()).relueLe);
  protected readonly duree = computed(() => dureeDeLaFormation(this.slug()));
  protected readonly slugDuRefaire = computed(() => slugDuRefaire(this.slug()));
  protected readonly minutes = computed(() => formationEnLigne(this.slug()).dureeEnMinutes);
  protected readonly revue = linkedSignal<Lecture, string | null>({
    source: this.lecture,
    computation: () => null,
  });
  protected readonly suivante = computed(() => {
    const suivante = formationSuivante(this.slug());
    return suivante && { titre: TITRES[suivante.slug], lien: cheminDeLaFormation(suivante.slug) };
  });
  protected readonly autresPublics = computed(() =>
    autresPublics(formationEnLigne(this.slug()).public),
  );

  protected readonly etapes = computed(() => etapesDe(this.contenu()));
  protected readonly affichee = suivreLesEtapes(
    computed(() => this.etapes().length),
    computed(() => this.lecture().passe),
  );
  protected readonly courante = computed(() => this.affichee() ?? 1);
  protected readonly faite = computed(() => this.estFaite(this.etapes()[this.courante() - 1]));
  protected readonly fragment = fragmentDeLEtape;
  protected readonly progres = suivreLeProgres(this.lecture, this.affichee);
  protected readonly refaireOuvert = linkedSignal<
    { readonly lecture: Lecture; readonly corrige: boolean },
    boolean
  >({
    source: () => ({
      lecture: this.lecture(),
      corrige: this.progres().criteres.atelier !== undefined,
    }),
    computation: ({ lecture, corrige }, avant) =>
      corrige || (avant?.source.lecture === lecture && avant.value),
  });

  protected numeroDe(genre: Etape['genre']): number {
    return this.etapes().findIndex((etape) => etape.genre === genre) + 1;
  }

  protected garder(morceau: Partial<Progres>): void {
    this.progres.update((avant) => ({
      ...avant,
      etape: Math.max(avant.etape, this.courante()),
      ...morceau,
    }));
  }

  protected compter(casRefait: CasRefaitRequestDto): void {
    const { slug } = this.lecture();
    const dejaGarde = Object.entries(lireLeProgres(this.lecture()).passages).some(
      ([pratique, { essais }]) => pratique === casRefait.question && essais.length > 0,
    );
    if (dejaGarde) {
      return;
    }
    garderLeProgres(slug, this.progres());
    this.ateliers.compter(slug, casRefait).subscribe({ error: () => undefined });
  }

  protected noter(atelier: AtelierDeLaFormation, etats: EtatsDesCriteres): void {
    const { criteres } = this.progres();
    this.garder({ criteres: { ...criteres, [atelier]: { ...criteres[atelier], ...etats } } });
  }

  protected effacer(): void {
    effacerLeProgres(this.slug());
    this.lecture.update((lecture) => ({ ...lecture, passe: lecture.passe + 1 }));
    void this.routeur.navigate([], {
      fragment: fragmentDeLEtape(1),
      queryParamsHandling: 'preserve',
    });
  }

  private estFaite({ genre, pratique = '' }: Etape): boolean {
    switch (genre) {
      case 'hypothese':
        return pratique in this.progres().passages;
      case 'atelier':
        return this.progres().criteres.atelier !== undefined;
      case 'refaire':
        return this.progres().criteres.refaire !== undefined;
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
