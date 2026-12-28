import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  injecterLocaleDeLaPage,
  type LocaleDuSite,
} from '../../../../core/config/locale-de-la-page';
import { DemoComponent } from '../cadre/demo.component';
import { OEUVRES, type Oeuvre } from './oeuvres';

@Component({
  selector: 'app-musaium-demo',
  standalone: true,
  imports: [DemoComponent],
  templateUrl: './musaium-demo.component.html',
  styles: `
    .oeuvre {
      max-height: 340px;
    }

    path {
      fill: none;
      stroke: var(--menthe);
      stroke-width: 1;
      stroke-linejoin: round;
    }

    circle {
      fill: var(--givre);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MusaiumDemoComponent {
  protected readonly oeuvres: readonly { readonly oeuvre: Oeuvre; readonly nom: string }[] = [
    { oeuvre: 'venus', nom: $localize`:@@demoMusaiumVenus:Vénus de Milo` },
    { oeuvre: 'victoire', nom: $localize`:@@demoMusaiumVictoire:Victoire de Samothrace` },
  ];

  protected readonly langues: readonly { readonly langue: LocaleDuSite; readonly nom: string }[] = [
    { langue: 'fr', nom: 'Français' },
    { langue: 'en', nom: 'English' },
  ];

  protected readonly oeuvre = signal<Oeuvre>('venus');
  protected readonly langue = signal<LocaleDuSite>(injecterLocaleDeLaPage());

  protected readonly dessin = computed(() => OEUVRES[this.oeuvre()].dessin);
  protected readonly explication = computed(
    () => OEUVRES[this.oeuvre()].explications[this.langue()],
  );
}
