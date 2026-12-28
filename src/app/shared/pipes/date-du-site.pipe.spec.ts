import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DateDuSitePipe, heureCourteDuSite } from './date-du-site.pipe';

function pipeEn(locale: string): DateDuSitePipe {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] });
  return TestBed.runInInjectionContext(() => new DateDuSitePipe());
}

describe('DateDuSitePipe', () => {
  it('date une publication du soir au jour de Paris, quel que soit le fuseau qui rend la page', () => {
    expect(pipeEn('fr').transform('2026-10-21T22:30:00Z')).toBe('22 octobre 2026');
  });

  it('suit l heure d hiver de Paris', () => {
    const pipe = pipeEn('fr');

    expect(pipe.transform('2026-12-31T23:30:00Z')).toBe('1er janvier 2027');
    expect(pipe.transform('2026-12-31T22:30:00Z')).toBe('31 décembre 2026');
  });

  it('ecrit la date dans la langue de la page', () => {
    expect(pipeEn('en').transform('2026-10-21T22:30:00Z')).toBe('October 22, 2026');
  });
});

describe('heureCourteDuSite', () => {
  const lue = (instant: string, locale: string) =>
    heureCourteDuSite(instant, locale).replace(/\s/g, ' ');

  it('donne l heure de Paris à la française, été comme hiver, minutes nulles comprises', () => {
    expect(lue('2026-12-28T09:15:00Z', 'fr')).toBe('10 h 15');
    expect(lue('2026-07-14T09:00:00Z', 'fr-FR')).toBe('11 h 00');
    expect(lue('2026-12-28T23:05:00Z', 'fr')).toBe('00 h 05');
  });

  it('garde l écriture de l anglais sur la page anglaise', () => {
    expect(lue('2026-12-28T09:15:00Z', 'en')).toBe('10:15 AM');
  });
});
