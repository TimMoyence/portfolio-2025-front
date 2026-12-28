import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Decisions, Hypothese, Passages } from '../hypotheses/hypothese.model';
import { issueDeLHypothese } from '../hypotheses/issue-d-une-hypothese';

const hypothesesPosees = (poses: number, total: number): string => {
  if (poses === 0) {
    return $localize`:@@hypotheses.bilan.aucun:0 hypothèse posée sur ${total}:total:`;
  }
  return poses === 1
    ? $localize`:@@hypotheses.bilan.un:1 hypothèse posée sur ${total}:total:`
    : $localize`:@@hypotheses.bilan.plusieurs:${poses}:poses: hypothèses posées sur ${total}:total:`;
};

const hypothesesDementies = (dementis: number): string =>
  dementis > 1
    ? $localize`:@@hypotheses.bilan.dementis:${dementis}:dementis: démenties`
    : $localize`:@@hypotheses.bilan.dementi:${dementis}:dementis: démentie`;

const pratiquesChangees = (noms: readonly string[]): string =>
  noms.length === 1
    ? $localize`:@@hypotheses.bilan.pratique:Vous changez 1 pratique\u00a0: ${noms[0]}:pratique:`
    : $localize`:@@hypotheses.bilan.pratiques:Vous changez ${noms.length}:nombre: pratiques\u00a0: ${noms.join(', ')}:pratiques:`;

@Component({
  selector: 'app-bilan-des-hypotheses',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="hypotheses__bilan" role="status">{{ bilan() }}</p>`,
  styleUrl: './bilan-des-hypotheses.component.scss',
})
export class BilanDesHypothesesComponent {
  readonly hypotheses = input.required<readonly Hypothese[]>();
  readonly passages = input.required<Passages>();
  readonly decisions = input.required<Decisions>();

  protected readonly bilan = computed(() => {
    const passages = this.passages();
    const issues = this.hypotheses().flatMap((hypothese) =>
      hypothese.pratique in passages
        ? [issueDeLHypothese(hypothese, passages[hypothese.pratique].reponse)]
        : [],
    );
    const poses = hypothesesPosees(issues.length, this.hypotheses().length);
    if (issues.length === 0) {
      return poses;
    }
    const compte = `${poses}, ${hypothesesDementies(issues.filter((issue) => issue === 'dementi').length)}.`;
    const changees = this.hypotheses()
      .filter(({ pratique }) => this.decisions()[pratique] === 'change')
      .map(({ nom }) => nom);
    return changees.length === 0 ? compte : `${compte} ${pratiquesChangees(changees)}`;
  });
}
