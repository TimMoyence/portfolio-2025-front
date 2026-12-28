import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DemoComponent } from './cadre/demo.component';

type Orientation = 'equipe' | 'cap';

interface Question {
  readonly intitule: string;
  readonly reponses: Readonly<Record<Orientation, string>>;
}

@Component({
  selector: 'app-maria-demo',
  standalone: true,
  imports: [DemoComponent],
  templateUrl: './maria-demo.component.html',
  styles: `
    circle {
      fill: none;
      stroke: var(--givre);
      stroke-width: 1.5;
    }

    .allumee {
      fill: var(--menthe);
      stroke: var(--menthe);
    }

    path {
      fill: none;
      stroke: var(--menthe);
      stroke-width: 1.5;
    }

    .suite {
      margin-top: 12px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MariaDemoComponent {
  protected readonly orientations: readonly Orientation[] = ['equipe', 'cap'];

  protected readonly etoiles = [
    { x: 60, y: 80 },
    { x: 210, y: 30 },
    { x: 360, y: 80 },
  ];

  protected readonly questions: readonly Question[] = [
    {
      intitule: $localize`:@@demoMariaQui:Qui doit progresser\u00a0?`,
      reponses: {
        equipe: $localize`:@@demoMariaQuiEquipe:Mon équipe`,
        cap: $localize`:@@demoMariaQuiMoi:Moi`,
      },
    },
    {
      intitule: $localize`:@@demoMariaResultat:Que voulez-vous obtenir\u00a0?`,
      reponses: {
        equipe: $localize`:@@demoMariaResultatEquipe:Un savoir-faire partagé`,
        cap: $localize`:@@demoMariaResultatCap:Une décision plus claire`,
      },
    },
    {
      intitule: $localize`:@@demoMariaCommencer:Par quoi commencer\u00a0?`,
      reponses: {
        equipe: $localize`:@@demoMariaCommencerEquipe:Un programme à construire`,
        cap: $localize`:@@demoMariaCommencerCap:Un échange en tête-à-tête`,
      },
    },
  ];

  protected readonly choisies = signal<readonly (Orientation | undefined)[]>([
    undefined,
    undefined,
    undefined,
  ]);

  protected readonly orientation = computed(() => {
    const choisies = this.choisies();
    if (choisies.includes(undefined)) return undefined;
    return choisies.filter((choisie) => choisie === 'equipe').length >= 2
      ? {
          nom: $localize`:@@demoMariaConception:Conception de formations`,
          suite: $localize`:@@demoMariaConceptionSuite:Votre équipe apprend ensemble, sur un programme construit pour elle.`,
        }
      : {
          nom: $localize`:@@demoMariaCoaching:Coaching`,
          suite: $localize`:@@demoMariaCoachingSuite:Vous avancez en tête-à-tête, à partir de votre situation.`,
        };
  });

  protected repondre(rang: number, orientation: Orientation): void {
    this.choisies.update((choisies) =>
      choisies.map((choisie, place) => (place === rang ? orientation : choisie)),
    );
  }
}
