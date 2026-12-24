import { LOCALE_ID } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { texteDe } from '../../../../testing/texte/textes-dom';
import { MaConstellationComponent } from './ma-constellation.component';

describe('MIE · la fenêtre de la constellation', () => {
  let fixture: ComponentFixture<MaConstellationComponent>;
  let fragment: BehaviorSubject<string | null>;

  const page = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const fenetre = (): HTMLDialogElement => page().querySelector('dialog')!;
  const cliquer = (selecteur: string): void => {
    page().querySelector<HTMLElement>(selecteur)?.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    fragment = new BehaviorSubject<string | null>(null);
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'fr' },
        { provide: ActivatedRoute, useValue: { fragment } },
      ],
    });
    fixture = TestBed.createComponent(MaConstellationComponent);
    fixture.detectChanges();
  });

  afterEach(() => fenetre().close());

  it('MIE-1 · fermée au départ, elle s ouvre sur un ciel vide', () => {
    expect(fenetre().open).toBeFalse();
    cliquer('.invitation button');

    expect(fenetre().open).toBeTrue();
    expect(page().querySelectorAll('.etoile[aria-pressed="false"]').length).toBe(40);
  });

  it('MIE-1 · deux clics sur la même étoile, un seul point ; retirer le dernier vide le tracé', () => {
    cliquer('.invitation button');
    cliquer('.etoile');
    cliquer('.etoile');

    expect(page().querySelector('dialog path')?.getAttribute('d')).toBe('M27 45');
    cliquer('form button[type="button"]');
    expect(page().querySelector('dialog path')?.getAttribute('d')).toBe('');
  });

  it('MIE-3 · un lien abîmé donne le message, un fragment étranger ne fait rien', () => {
    fragment.next('guide-titre');
    fixture.detectChanges();
    expect(fenetre().open).toBeFalse();

    fragment.next('constellation=%E0%A4%A');
    fixture.detectChanges();
    expect(fenetre().open).toBeTrue();
    expect(texteDe(page().querySelector('[role="status"]'))).toBe(
      'Ce lien ne contient pas de constellation lisible.',
    );
  });

  it('MIE-2 · un lien lisible montre le dessin, sans lien à copier', () => {
    fragment.next('constellation=1.03071221.TGUgVm9pbGllcg');
    fixture.detectChanges();

    expect(texteDe(page().querySelector('h2'))).toBe('Le Voilier');
    expect(page().querySelector('dialog svg')?.getAttribute('role')).toBe('img');
    expect(page().querySelector('input')).toBeNull();
  });
});
