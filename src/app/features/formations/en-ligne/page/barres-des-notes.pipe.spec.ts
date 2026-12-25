import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BarresDesNotesPipe } from './barres-des-notes.pipe';

describe('une ligne de notes devient une paire de barres', () => {
  it('0,6 et 0 → 60 % et 0 % du rail, chacune sous le nom de sa colonne', () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'fr' }] });
    const pipe = TestBed.runInInjectionContext(() => new BarresDesNotesPipe());

    expect(pipe.transform(['0.6', '0'], ['Avec', 'Sans'])).toEqual([
      { nom: 'Avec', valeur: '0,60', debut: 0, fin: 60 },
      { nom: 'Sans', valeur: '0,00', debut: 0, fin: 0 },
    ]);
  });
});
