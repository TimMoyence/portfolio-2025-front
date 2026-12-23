import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { injecterLocaleDeLaPage } from '../../../core/config/locale-de-la-page';
import { enEuros, enPourcentage, lireNombre } from './calculs/nombres';
import {
  calculerLaRentabilite,
  type Hypothese,
  type RefusDeRentabilite,
} from './calculs/rentabilite';
import { ChampDeDemoComponent } from './cadre/champ-de-demo.component';
import { DemoComponent } from './cadre/demo.component';

@Component({
  selector: 'app-zenfirst-demo',
  standalone: true,
  imports: [DemoComponent, ChampDeDemoComponent],
  templateUrl: './zenfirst-demo.component.html',
  styles: `
    .barres {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 12px 16px;
      color: var(--text);
      font-size: 0.9375rem;
    }

    i {
      height: 28px;
      border-radius: 4px;
      background: var(--gold);
      transform-origin: left;
      transition: transform 0.6s var(--ease);
    }

    .ventes {
      background: var(--menthe);
    }

    @media (prefers-reduced-motion: reduce) {
      i {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ZenfirstDemoComponent {
  protected readonly prestations = signal('40');
  protected readonly prix = signal('450');
  protected readonly charges = signal('12000');

  private readonly locale = injecterLocaleDeLaPage();
  private readonly issue = computed(() =>
    calculerLaRentabilite({
      prestations: lireNombre(this.prestations(), this.locale),
      prix: lireNombre(this.prix(), this.locale),
      charges: lireNombre(this.charges(), this.locale),
    }),
  );

  protected readonly bilan = computed(() => {
    const issue = this.issue();
    if (issue.refus) return undefined;
    return {
      resultat: enEuros(issue.resultat, this.locale),
      marge: issue.marge === null ? undefined : enPourcentage(issue.marge, this.locale),
    };
  });

  protected readonly barres = computed(() => {
    const issue = this.issue();
    const { ventes, charges } = issue.refus ? { ventes: 0, charges: 0 } : issue;
    const plusGrande = Math.max(ventes, charges, 1);
    return [
      { nom: $localize`:@@demoRentaVentes:Ventes`, part: ventes / plusGrande, ventes: true },
      {
        nom: $localize`:@@demoRentaBarreCharges:Charges`,
        part: charges / plusGrande,
        ventes: false,
      },
    ];
  });

  private readonly messages: Readonly<Record<RefusDeRentabilite['refus'], string>> = {
    positif: $localize`:@@demoRentaRefusPositif:Indiquez un nombre positif.`,
    entier: $localize`:@@demoRentaRefusEntier:Indiquez un nombre entier de prestations.`,
    prix: $localize`:@@demoRentaRefusPrix:Indiquez un prix d'au moins ${enEuros(1, this.locale)}:minimum:.`,
  };

  protected readonly message = computed(() => {
    const { refus } = this.issue();
    return refus && this.messages[refus];
  });

  protected refuse(champ: Hypothese): boolean {
    const issue = this.issue();
    return issue.refus !== undefined && issue.champ === champ;
  }
}
