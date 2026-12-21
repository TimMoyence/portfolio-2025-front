import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';

const AVEC_UNE_TOUCHE = (evenement: MouseEvent): boolean =>
  evenement.button !== 0 ||
  evenement.ctrlKey ||
  evenement.metaKey ||
  evenement.shiftKey ||
  evenement.altKey;

@Component({
  selector: 'app-skip-link',
  standalone: true,
  template: `
    <a
      class="skip-link"
      [attr.href]="lien()"
      (click)="aller($event)"
      i18n="skipLink.label|Skip to main content@@skipLinkLabel"
    >
      Passer au contenu principal
    </a>
  `,
  styles: [
    `
      :host {
        --skip-bg: theme('colors.scheme-surface');
        --skip-text: theme('colors.scheme-text');
        --skip-ring: theme('colors.scheme-accent');
      }

      .skip-link {
        position: absolute;
        top: 0.5rem;
        left: 0.5rem;
        padding: 0.5rem 1rem;
        background: var(--skip-bg);
        color: var(--skip-text);
        border-radius: 999px;
        z-index: 9999;
        font-weight: 600;
        text-decoration: none;
        box-shadow: 0 0 0 2px var(--skip-ring);
        transform: translateY(-200%);
        transition: transform 0.15s ease-out;
      }

      .skip-link:focus-visible {
        transform: translateY(0);
        outline: none;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkipLinkComponent {
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly adresse = signal(this.location.path());
  private readonly cible = computed(() => `${this.adresse().split('#')[0]}#main-content`);
  protected readonly lien = computed(() => this.location.prepareExternalUrl(this.cible()));

  constructor() {
    inject(DestroyRef).onDestroy(
      this.location.onUrlChange(() => this.adresse.set(this.location.path())),
    );
  }

  protected aller(evenement: MouseEvent): void {
    if (AVEC_UNE_TOUCHE(evenement)) {
      return;
    }
    evenement.preventDefault();
    void this.router.navigateByUrl(this.cible());
  }
}
