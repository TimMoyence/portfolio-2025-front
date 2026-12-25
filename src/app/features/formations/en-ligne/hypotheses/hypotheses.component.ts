import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { HypotheseComponent } from './hypothese/hypothese.component';
import type { DecisionDuLecteur, IssueDUneHypothese, Hypothese } from './hypothese.model';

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
  selector: 'app-hypotheses',
  standalone: true,
  imports: [HypotheseComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hypotheses.component.html',
  styleUrl: './hypotheses.component.scss',
})
export class HypothesesComponent {
  readonly hypotheses = input.required<readonly Hypothese[]>();

  private readonly issues = signal<Readonly<Record<string, IssueDUneHypothese>>>({});
  protected readonly decisions = signal<Readonly<Record<string, DecisionDuLecteur>>>({});

  protected readonly bilan = computed(() => {
    const issues = Object.values(this.issues());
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

  protected noter(pratique: string, issue: IssueDUneHypothese): void {
    this.issues.update((issues) => ({ ...issues, [pratique]: issue }));
  }

  protected decider(pratique: string, decision: DecisionDuLecteur): void {
    this.decisions.update((decisions) => ({ ...decisions, [pratique]: decision }));
  }
}
