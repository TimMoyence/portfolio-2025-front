import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { injecterLocaleDeLaPage } from '../../../core/config/locale-de-la-page';
import { PRIX_PAR_JOUR, VELOS_AU_PLUS, deviser, type RefusDeDevis } from './calculs/devis';
import { enEuros, lireNombre } from './calculs/nombres';
import { ChampDeDemoComponent } from './cadre/champ-de-demo.component';
import { DemoComponent } from './cadre/demo.component';

const JOURS_DESSINES = 14;
const GRILLE = Array.from({ length: VELOS_AU_PLUS * JOURS_DESSINES }, (_, rang) => ({
  cle: rang,
  jour: rang % JOURS_DESSINES,
  velo: Math.floor(rang / JOURS_DESSINES),
}));

@Component({
  selector: 'app-atlanticbike-demo',
  standalone: true,
  imports: [DemoComponent, ChampDeDemoComponent],
  templateUrl: './atlanticbike-demo.component.html',
  styles: `
    circle {
      fill: var(--border);
      transition: fill 0.3s;
    }

    .loue {
      fill: var(--menthe);
    }

    @media (prefers-reduced-motion: reduce) {
      circle {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtlanticbikeDemoComponent {
  protected readonly velos = signal('2');
  protected readonly debut = signal('2027-07-12');
  protected readonly fin = signal('2027-07-14');

  private readonly locale = injecterLocaleDeLaPage();

  protected readonly consigne = $localize`:@@demoVelosConsigne:Chaque vélo coûte ${enEuros(PRIX_PAR_JOUR, this.locale)}:prix: par jour. Le premier et le dernier jour comptent.`;

  protected readonly devis = computed(() =>
    deviser(lireNombre(this.velos(), this.locale), this.debut(), this.fin()),
  );

  protected readonly prix = computed(() => {
    const devis = this.devis();
    if (devis.refus) return undefined;
    const { jours, total } = devis;
    return {
      total: enEuros(total, this.locale),
      duree:
        jours === 1
          ? $localize`:@@demoVelosUnJour:1 jour`
          : $localize`:@@demoVelosJours:${jours}:jours: jours`,
    };
  });

  protected readonly points = computed(() => {
    const devis = this.devis();
    return GRILLE.map(({ cle, jour, velo }) => ({
      cle,
      x: 15 + jour * 30,
      y: 8 + velo * 15,
      loue: !devis.refus && jour < devis.jours && velo < devis.velos,
    }));
  });

  private readonly messages: Readonly<Record<RefusDeDevis['refus'], string>> = {
    velos: $localize`:@@demoVelosRefusNombre:Choisissez de 1 à 10 vélos.`,
    dates: $localize`:@@demoVelosRefusDates:Choisissez une date de début et une date de fin.`,
    ordre: $localize`:@@demoVelosRefusOrdre:La fin doit suivre le début\u00a0: choisissez une date plus tardive.`,
  };

  protected readonly message = computed(() => {
    const { refus } = this.devis();
    return refus && this.messages[refus];
  });
}
