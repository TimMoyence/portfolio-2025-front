import { ViewportScroller } from '@angular/common';
import { LOCALE_ID, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { throwError } from 'rxjs';
import {
  buildAuthSession,
  createAuthPortStub,
} from '../../../../../testing/factories/auth.factory';
import { navbarMontee } from '../../../../../testing/page/navbar-montee';
import { texteDe } from '../../../../../testing/texte/textes-dom';
import { AUTH_PORT } from '../../../../core/ports/auth.port';
import { AuthStateService } from '../../../../core/services/auth-state.service';

describe('NavbarComponent', () => {
  const authPort = createAuthPortStub();
  const navbar = navbarMontee(
    { provide: AUTH_PORT, useValue: authPort },
    { provide: LOCALE_ID, useValue: 'fr' },
  );

  const barre = (): Element => navbar.racine.querySelector('nav.asili-nav') as Element;

  const bouton = (): HTMLButtonElement =>
    navbar.racine.querySelector('button.asili-burger') as HTMLButtonElement;

  const glisserSousLeMenu = (classe: string, haut: number): void => {
    const bloc = document.createElement('div');
    bloc.className = classe;
    bloc.style.cssText = `position:fixed;top:${haut}px;left:0;width:10px;height:200px`;
    document.body.append(bloc);
    window.dispatchEvent(new Event('scroll'));
    navbar.fixture.detectChanges();
    bloc.remove();
  };

  const ouvrirLeMenu = (): void => {
    bouton().click();
    navbar.fixture.detectChanges();
  };

  for (const [classe, haut, attendue] of [
    ['papier', 0, 'sur-papier'],
    ['asili-footer', 0, 'sur-pied'],
    ['papier', 400, null],
  ] as const) {
    it(`un bloc « ${classe} » à ${haut} px donne au menu : ${attendue ?? 'aucun fond'}`, () => {
      glisserSousLeMenu(classe, haut);

      expect([...barre().classList].filter((nom) => nom.startsWith('sur-'))).toEqual(
        attendue ? [attendue] : [],
      );
    });
  }

  it('mène à la même page en anglais', () => {
    const lien = navbar.racine.querySelector('.asili-lang__switch');

    expect(texteDe(lien)).toBe('EN');
    expect(lien?.getAttribute('href')).toMatch(/^\/en/);
  });

  it('dit « Fermer » une fois ouverte, puis Échap la referme et rend le focus au bouton', () => {
    document.body.append(navbar.racine);
    expect(texteDe(bouton())).toBe('Menu');

    ouvrirLeMenu();
    expect(texteDe(bouton())).toBe('Fermer');
    expect(bouton().getAttribute('aria-expanded')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    navbar.fixture.detectChanges();
    expect(bouton().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bouton());
    navbar.racine.remove();
  });

  it('se referme quand le focus part dans la page', () => {
    const dehors = document.createElement('button');
    ouvrirLeMenu();

    barre().dispatchEvent(new FocusEvent('focusout', { relatedTarget: dehors, bubbles: true }));
    navbar.fixture.detectChanges();

    expect(bouton().getAttribute('aria-expanded')).toBe('false');
  });

  describe('defilement vers une ancre', () => {
    let cible: HTMLElement;

    beforeEach(() => {
      cible = document.createElement('section');
      cible.id = 'section-visee';
      cible.style.margin = '3000px 0';
      cible.style.height = '400px';
      document.body.append(navbar.racine, cible);
      document.documentElement.style.scrollBehavior = 'auto';
      navbar.fixture.detectChanges();
    });

    afterEach(() => {
      cible.remove();
      navbar.racine.remove();
      window.scrollTo(0, 0);
      document.documentElement.style.scrollBehavior = '';
    });

    it('arrete la section visee sous la barre fixe, pas dessous', () => {
      TestBed.inject(ViewportScroller).scrollToAnchor('section-visee');

      const basDeLaBarre = barre().getBoundingClientRect().bottom;
      expect(basDeLaBarre).toBeGreaterThan(0);
      expect(cible.getBoundingClientRect().top).toBeCloseTo(basDeLaBarre, 0);
    });

    it('rend toute la hauteur a la page quand la barre disparait', () => {
      navbar.fixture.destroy();

      TestBed.inject(ViewportScroller).scrollToAnchor('section-visee');

      expect(cible.getBoundingClientRect().top).toBeCloseTo(0, 0);
    });
  });

  describe('deconnexion', () => {
    const seDeconnecter = (): jasmine.Spy => {
      const navigation = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      navbar.racine.querySelector<HTMLButtonElement>('.asili-nav__side button')?.click();
      return navigation;
    };

    beforeEach(() => {
      authPort.logout.calls.reset();
      TestBed.inject(AuthStateService).login(buildAuthSession());
      navbar.fixture.detectChanges();
    });

    it("revoque la session serveur, purge la session locale et ramène à l'accueil", () => {
      const navigation = seDeconnecter();

      expect(authPort.logout).toHaveBeenCalledWith();
      expect(TestBed.inject(AuthStateService).isLoggedIn()).toBeFalse();
      expect(navigation).toHaveBeenCalledWith(['/']);
    });

    it('deconnecte localement meme si la revocation serveur echoue', () => {
      authPort.logout.and.returnValue(throwError(() => new Error('API injoignable')));

      expect(seDeconnecter()).toHaveBeenCalledWith(['/']);
      expect(authPort.logout).toHaveBeenCalledWith();
      expect(TestBed.inject(AuthStateService).isLoggedIn()).toBeFalse();
    });
  });
});

describe('NavbarComponent au rendu serveur', () => {
  const navbar = navbarMontee({ provide: PLATFORM_ID, useValue: 'server' });

  it('sert tous les liens, et une langue sans adresse devinée', () => {
    expect(navbar.racine.querySelectorAll('[data-menu] a[href]').length).toBe(6);
    expect(navbar.racine.querySelector('.asili-lang__switch')?.getAttribute('href')).toBe('#');
  });
});
