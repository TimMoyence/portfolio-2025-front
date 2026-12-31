import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import type { CasRefaitRequestDto } from '../../../../../../contrat/types.gen';
import { EtapeDirective } from '../etapes/etape.directive';
import { numeroDeLHypothese } from '../etapes/etapes';
import { HypotheseComponent } from './hypothese/hypothese.component';
import type { Decisions, DecisionDuLecteur, Hypothese, Passages, Reponse } from './hypothese.model';
import { hypotheseARefaire, issueDeLHypothese } from './issue-d-une-hypothese';

@Component({
  selector: 'app-hypotheses',
  standalone: true,
  imports: [EtapeDirective, HypotheseComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (hypothese of hypotheses(); track hypothese.pratique; let rang = $index) {
      <section [appEtape]="numero(rang)" [affichee]="affichee()">
        <app-hypothese
          [hypothese]="hypothese"
          [decision]="decisions()[hypothese.pratique]"
          [passage]="passages()[hypothese.pratique]"
          [revue]="revue() === hypothese.pratique"
          (pose)="noter(hypothese.pratique, $event)"
          (essaie)="essayer(hypothese, $event)"
          (decide)="decider(hypothese.pratique, $event)"
        />
      </section>
    }
  `,
  styles: `
    section[id] + section[id] {
      margin-top: var(--s-5);
      padding-top: var(--s-4);
      border-top: 1px solid var(--border);
    }
  `,
})
export class HypothesesComponent {
  readonly hypotheses = input.required<readonly Hypothese[]>();
  readonly affichee = input<number | null>(null);
  readonly revue = input<string | null>(null);
  readonly passages = model<Passages>({});
  readonly decisions = model<Decisions>({});
  readonly refait = output<CasRefaitRequestDto>();

  protected readonly numero = numeroDeLHypothese;

  protected noter(pratique: string, reponse: Reponse): void {
    this.passages.update((passages) => ({ ...passages, [pratique]: { reponse, essais: [] } }));
  }

  protected essayer(hypothese: Hypothese, essai: Reponse): void {
    const { pratique } = hypothese;
    const { reponse, essais } = this.passages()[pratique];
    this.passages.update((passages) => ({
      ...passages,
      [pratique]: { reponse, essais: [...essais, essai] },
    }));
    if (essais.length === 0) {
      this.refait.emit({
        question: pratique,
        avant: issueDeLHypothese(hypothese, reponse) === 'confirme',
        apres: issueDeLHypothese(hypotheseARefaire(hypothese), essai) === 'confirme',
      });
    }
  }

  protected decider(pratique: string, decision: DecisionDuLecteur): void {
    this.decisions.update((decisions) => ({ ...decisions, [pratique]: decision }));
  }
}
