import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { PariComponent } from './pari/pari.component';
import type { DecisionDuLecteur, IssueDUnPari, Pari } from './pari.model';

const parisPoses = (poses: number, total: number): string => {
  if (poses === 0) {
    return $localize`:@@paris.bilan.aucun:0 pari posé sur ${total}:total:`;
  }
  return poses === 1
    ? $localize`:@@paris.bilan.un:1 pari posé sur ${total}:total:`
    : $localize`:@@paris.bilan.plusieurs:${poses}:poses: paris posés sur ${total}:total:`;
};

const parisDementis = (dementis: number): string =>
  dementis > 1
    ? $localize`:@@paris.bilan.dementis:${dementis}:dementis: démentis`
    : $localize`:@@paris.bilan.dementi:${dementis}:dementis: démenti`;

const pratiquesChangees = (noms: readonly string[]): string =>
  noms.length === 1
    ? $localize`:@@paris.bilan.pratique:Vous changez 1 pratique\u00a0: ${noms[0]}:pratique:`
    : $localize`:@@paris.bilan.pratiques:Vous changez ${noms.length}:nombre: pratiques\u00a0: ${noms.join(', ')}:pratiques:`;

@Component({
  selector: 'app-paris',
  standalone: true,
  imports: [PariComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './paris.component.html',
  styleUrl: './paris.component.scss',
})
export class ParisComponent {
  readonly paris = input.required<readonly Pari[]>();

  private readonly issues = signal<Readonly<Record<string, IssueDUnPari>>>({});
  protected readonly decisions = signal<Readonly<Record<string, DecisionDuLecteur>>>({});

  protected readonly bilan = computed(() => {
    const issues = Object.values(this.issues());
    const poses = parisPoses(issues.length, this.paris().length);
    if (issues.length === 0) {
      return poses;
    }
    const compte = `${poses}, ${parisDementis(issues.filter((issue) => issue === 'dementi').length)}.`;
    const changees = this.paris()
      .filter(({ pratique }) => this.decisions()[pratique] === 'change')
      .map(({ nom }) => nom);
    return changees.length === 0 ? compte : `${compte} ${pratiquesChangees(changees)}`;
  });

  protected noter(pratique: string, issue: IssueDUnPari): void {
    this.issues.update((issues) => ({ ...issues, [pratique]: issue }));
  }

  protected decider(pratique: string, decision: DecisionDuLecteur): void {
    this.decisions.update((decisions) => ({ ...decisions, [pratique]: decision }));
  }
}
