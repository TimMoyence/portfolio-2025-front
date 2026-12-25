import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { EtapeDirective } from '../etapes/etape.directive';
import { HypotheseComponent } from './hypothese/hypothese.component';
import type {
  Decisions,
  DecisionDuLecteur,
  Hypothese,
  IssueDUneHypothese,
  Issues,
} from './hypothese.model';

const PREMIERE_ETAPE = 2;

@Component({
  selector: 'app-hypotheses',
  standalone: true,
  imports: [EtapeDirective, HypotheseComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (hypothese of hypotheses(); track hypothese.pratique; let rang = $index) {
      <section [appEtape]="premiere + rang" [affichee]="affichee()">
        <app-hypothese
          [hypothese]="hypothese"
          [decision]="decisions()[hypothese.pratique]"
          (pose)="noter(hypothese.pratique, $event)"
          (decide)="decider(hypothese.pratique, $event)"
        />
      </section>
    }
  `,
})
export class HypothesesComponent {
  readonly hypotheses = input.required<readonly Hypothese[]>();
  readonly affichee = input<number | null>(null);
  readonly issues = model<Issues>({});
  readonly decisions = model<Decisions>({});

  protected readonly premiere = PREMIERE_ETAPE;

  protected noter(pratique: string, issue: IssueDUneHypothese): void {
    this.issues.update((issues) => ({ ...issues, [pratique]: issue }));
  }

  protected decider(pratique: string, decision: DecisionDuLecteur): void {
    this.decisions.update((decisions) => ({ ...decisions, [pratique]: decision }));
  }
}
