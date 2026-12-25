import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type {
  ProgresDUnAtelierDto,
  ProgresDUneFormationDto,
  ProgresDUneQuestionDto,
} from '../../../../../contrat/types.gen';
import {
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../../core/config/formations/formations-en-ligne';
import { ATELIER_PORT } from '../../../core/ports/atelier.port';
import { CONTENUS } from '../en-ligne/contenus/contenus';
import { TITRES } from '../en-ligne/contenus/titres';
import { valeurEnClair } from '../en-ligne/hypotheses/issue-d-une-hypothese';

type Compte = Pick<ProgresDUneQuestionDto, 'casRefaits' | 'avant' | 'apres'>;

const enClair = (part: number | undefined, dire: (part: string) => string): readonly string[] =>
  part === undefined ? [] : [dire(valeurEnClair(part, '%'))];

function casRefaits({ casRefaits, avant, apres }: Compte): string {
  return [
    casRefaits === 1
      ? $localize`:@@progres.unCas:1 cas refait`
      : $localize`:@@progres.cas:${casRefaits}:nombre: cas refaits`,
    ...enClair(avant, (part) => $localize`:@@progres.avant:${part}:part: avant`),
    ...enClair(apres, (part) => $localize`:@@progres.apres:${part}:part: après`),
  ].join(' · ');
}

function criteresReussis({ premier, refaire }: ProgresDUnAtelierDto): string {
  const parts = [
    ...enClair(premier, (part) => $localize`:@@progres.premier:${part}:part: des critères réussis`),
    ...enClair(refaire, (part) => $localize`:@@progres.refaire:${part}:part: au refaire`),
  ];
  return parts.length === 0
    ? $localize`:@@progres.sansCritere:aucun critère tranché`
    : parts.join(' · ');
}

const totalDe = (compte: Compte): string => (compte.casRefaits > 0 ? casRefaits(compte) : '');

function detailDe(slug: SlugDeFormation, comptes: readonly ProgresDUneQuestionDto[]) {
  const hypotheses = CONTENUS[slug].hypotheses ?? [];
  return comptes.map((compte) => ({
    question: compte.question,
    nom: hypotheses.find(({ pratique }) => pratique === compte.question)?.nom,
    total: totalDe(compte),
  }));
}

const lignesDe = (slug: SlugDeFormation, progres: readonly ProgresDUneFormationDto[]) =>
  progres
    .filter(({ formation }) => formation === slug)
    .map((formation) => ({
      slug,
      titre: TITRES[slug],
      total: totalDe(formation),
      atelier: formation.atelier.corrections > 0 ? criteresReussis(formation.atelier) : '',
      hypotheses: detailDe(slug, formation.hypotheses),
    }));

@Component({
  selector: 'app-progres',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './progres.component.html',
  styleUrl: './progres.component.scss',
})
export class ProgresComponent {
  private readonly ateliers = inject(ATELIER_PORT);
  private readonly destruction = inject(DestroyRef);

  protected readonly echec = signal(false);
  private readonly progres = signal<readonly ProgresDUneFormationDto[] | null>(null);

  protected readonly formations = computed(() => {
    const progres = this.progres();
    return progres && FORMATIONS_EN_LIGNE.flatMap(({ slug }) => lignesDe(slug, progres));
  });

  constructor() {
    this.lire();
  }

  protected lire(): void {
    this.echec.set(false);
    this.ateliers
      .progres()
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (progres) => this.progres.set(progres),
        error: () => this.echec.set(true),
      });
  }
}
