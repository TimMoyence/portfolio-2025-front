import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { EtapeDirective } from '../etapes/etape.directive';
import { numeroDeLHypothese } from '../etapes/etapes';
import { HypotheseComponent } from './hypothese/hypothese.component';
import type { Decisions, DecisionDuLecteur, Hypothese, Passages, Reponse } from './hypothese.model';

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
          (essaie)="essayer(hypothese.pratique, $event)"
          (decide)="decider(hypothese.pratique, $event)"
        />
      </section>
    }
  `,
})
export class HypothesesComponent {
  readonly hypotheses = input.required<readonly Hypothese[]>();
  readonly affichee = input<number | null>(null);
  readonly revue = input<string | null>(null);
  readonly passages = model<Passages>({});
  readonly decisions = model<Decisions>({});

  protected readonly numero = numeroDeLHypothese;

  protected noter(pratique: string, reponse: Reponse): void {
    this.passages.update((passages) => ({ ...passages, [pratique]: { reponse, essais: [] } }));
  }

  protected essayer(pratique: string, essai: Reponse): void {
    this.passages.update((passages) => {
      const { reponse, essais } = passages[pratique];
      return { ...passages, [pratique]: { reponse, essais: [...essais, essai] } };
    });
  }

  protected decider(pratique: string, decision: DecisionDuLecteur): void {
    this.decisions.update((decisions) => ({ ...decisions, [pratique]: decision }));
  }
}
