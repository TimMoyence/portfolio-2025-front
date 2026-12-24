import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { injecterLocaleDeLaPage } from '../../../core/config/locale-de-la-page';
import { LOTS, assembler, type Lot } from './calculs/assemblage';
import { lireNombre } from './calculs/nombres';
import { ChampDeDemoComponent } from './cadre/champ-de-demo.component';
import { DemoComponent } from './cadre/demo.component';

const forme = (litres: number, dessous = 0): string => {
  const part = (volume: number): number => volume / (LOTS.A + LOTS.B);
  return `translateY(${-100 * part(dessous)}%) scaleY(${part(litres)})`;
};

@Component({
  selector: 'app-chais-demo',
  standalone: true,
  imports: [DemoComponent, ChampDeDemoComponent],
  templateUrl: './chais-demo.component.html',
  styles: `
    rect {
      fill: var(--gold);
      transform-box: fill-box;
      transform-origin: bottom;
      transition: transform 0.6s var(--ease);
    }

    [data-lot='B'] {
      fill: var(--menthe);
    }

    .prise {
      fill: var(--glass-line);
    }

    text {
      fill: var(--text-strong);
      font-size: 20px;
      text-anchor: middle;
    }

    .cuve {
      fill: none;
      stroke: var(--givre);
      stroke-width: 1.5;
    }

    @media (prefers-reduced-motion: reduce) {
      rect {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChaisDemoComponent {
  protected readonly saisieA = signal('120');
  protected readonly saisieB = signal('80');

  private readonly locale = injecterLocaleDeLaPage();
  private readonly issue = computed(() =>
    assembler({
      A: lireNombre(this.saisieA(), this.locale),
      B: lireNombre(this.saisieB(), this.locale),
    }),
  );

  protected readonly assemblage = computed(() => {
    const issue = this.issue();
    return issue.refus ? undefined : issue;
  });

  protected readonly cuves = computed(() => {
    const assemblage = this.assemblage();
    const deLot = (lot: Lot) => {
      const reste = assemblage?.restes[lot] ?? LOTS[lot];
      return [
        { lot, prise: false, forme: forme(reste) },
        { lot, prise: true, forme: forme(LOTS[lot] - reste, reste) },
      ];
    };
    const pris = assemblage?.pris ?? { A: 0, B: 0 };
    return [
      { cle: 'A', x: 5, nom: $localize`:@@demoChaisCuveA:Lot A`, parts: deLot('A') },
      { cle: 'B', x: 140, nom: $localize`:@@demoChaisCuveB:Lot B`, parts: deLot('B') },
      {
        cle: 'assemblage',
        x: 295,
        nom: $localize`:@@demoChaisCuveAssemblage:Assemblage`,
        parts: [
          { lot: 'A', prise: false, forme: forme(pris.A) },
          { lot: 'B', prise: false, forme: forme(pris.B, pris.A) },
        ],
      },
    ];
  });

  protected readonly message = computed(() => {
    const issue = this.issue();
    if (!issue.refus) return undefined;
    if (issue.refus === 'un-seul-lot')
      return $localize`:@@demoChaisDeuxLots:Prenez de l'eau-de-vie dans les deux lots pour composer un assemblage.`;
    const contenance = LOTS[issue.lot];
    return issue.refus === 'format'
      ? $localize`:@@demoChaisFormat:Indiquez un volume en litres entiers, de 0 à ${contenance}:contenance:.`
      : $localize`:@@demoChaisDepassement:Le lot ${issue.lot}:lot: n'a que ${contenance}:contenance:\u00a0L\u00a0: prenez-en ${contenance}:contenance: au plus.`;
  });

  protected refuse(lot: Lot): boolean {
    const issue = this.issue();
    if (!issue.refus) return false;
    if (issue.refus !== 'un-seul-lot') return issue.lot === lot;
    const saisie = lot === 'A' ? this.saisieA() : this.saisieB();
    return !lireNombre(saisie, this.locale);
  }
}
