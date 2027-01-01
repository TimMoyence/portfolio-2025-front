import { DOCUMENT, isPlatformBrowser, ViewportScroller } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  LOCALE_ID,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { LOCALES_DU_SITE, langueDuSite } from '../../../../core/config/locales';
import { cheminEnLocale } from '../../../../core/seo/pages/chemins';
import { CHEMINS_DE_LA_NAVIGATION, nomCourtServi } from '../../../../core/seo/site-servi';
import { AuthStateService } from '../../../../core/services/auth-state.service';

const PASSE_SOUS_LE_MENU = '.hero-texte, .sous-le-menu section, .ronde .file, .ronde .commandes';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
  host: {
    '(window:scroll)': 'situerLeMenu()',
    '(window:resize)': 'suivreLaFenetre()',
    '(document:keydown.escape)': 'refermer()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent {
  protected readonly liens = CHEMINS_DE_LA_NAVIGATION.map((href) => ({
    href,
    label: nomCourtServi(href),
  }));

  protected readonly authState = inject(AuthStateService);

  protected readonly autreLangue = langueDuSite(inject(LOCALE_ID)) === 'fr' ? 'en' : 'fr';

  protected readonly nomDeLAutreLangue = $localize`:@@navSwitchLocaleAriaLabel:Voir le site en anglais`;

  protected readonly dessous = signal<'papier' | 'pied' | null>(null);

  protected readonly surDuTexte = signal(false);

  protected readonly menuOuvert = signal(false);

  protected readonly adresseDansLAutreLangue = signal('#');

  private readonly bouton = viewChild.required<ElementRef<HTMLButtonElement>>('bouton');

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly document = inject(DOCUMENT);

  private readonly dansLeNavigateur = isPlatformBrowser(inject(PLATFORM_ID));

  constructor() {
    if (!this.dansLeNavigateur) return;
    const injector = inject(Injector);
    const defilement = inject(ViewportScroller);
    defilement.setOffset(() => [0, this.basDuMenu()]);
    inject(DestroyRef).onDestroy(() => defilement.setOffset([0, 0]));
    this.suivreLaPage();
    afterNextRender(() => this.situerLeMenu());
    inject(Router)
      .events.pipe(
        filter((evenement) => evenement instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.suivreLaPage();
        this.fermer();
        afterNextRender(() => this.situerLeMenu(), { injector });
      });
  }

  private unTextePasseSousLeMenu(bas: number): boolean {
    return [...this.document.querySelectorAll(PASSE_SOUS_LE_MENU)].some((texte) => {
      const { top, bottom } = texte.getBoundingClientRect();
      if (top >= bas || bottom <= 0) return false;
      const style = getComputedStyle(texte);
      return (
        style.animationName === 'none' || style.getPropertyValue('--fondu-sous-le-menu') !== '1'
      );
    });
  }

  protected situerLeMenu(): void {
    if (!this.dansLeNavigateur) return;
    const bas = this.basDuMenu();
    const milieu = bas / 2;
    this.surDuTexte.set(this.unTextePasseSousLeMenu(bas));
    const passe = [...this.document.querySelectorAll('.papier, .asili-footer')].find((bloc) => {
      const { top, bottom } = bloc.getBoundingClientRect();
      return top <= milieu && bottom > milieu;
    });
    if (!passe) this.dessous.set(null);
    else this.dessous.set(passe.classList.contains('papier') ? 'papier' : 'pied');
  }

  protected suivreLaFenetre(): void {
    this.situerLeMenu();
    if (this.bouton().nativeElement.offsetParent === null) this.fermer();
  }

  protected basculer(): void {
    if (this.menuOuvert()) this.refermer();
    else this.menuOuvert.set(true);
  }

  protected fermer(): void {
    this.menuOuvert.set(false);
  }

  protected refermer(): void {
    if (!this.menuOuvert()) return;
    this.fermer();
    this.bouton().nativeElement.focus();
  }

  protected fermerSiLeFocusSort({ relatedTarget }: FocusEvent): void {
    if (relatedTarget instanceof Node && !this.hote.contains(relatedTarget)) this.fermer();
  }

  protected logout(): void {
    this.fermer();
    this.authState.logoutEtAccueil();
  }

  private suivreLaPage(): void {
    this.adresseDansLAutreLangue.set(
      cheminEnLocale(window.location.pathname, this.autreLangue, LOCALES_DU_SITE),
    );
  }

  private basDuMenu(): number {
    return this.hote.querySelector('.asili-nav__inner')?.getBoundingClientRect().bottom ?? 0;
  }
}
