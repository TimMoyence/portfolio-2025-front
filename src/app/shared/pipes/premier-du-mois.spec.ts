import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DateDuSitePipe, JourDuSitePipe } from './date-du-site.pipe';

function pipesEn(locale: string): { date: DateDuSitePipe; jour: JourDuSitePipe } {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] });
  return TestBed.runInInjectionContext(() => ({
    date: new DateDuSitePipe(),
    jour: new JourDuSitePipe(),
  }));
}

describe('TXT-2 · le premier du mois à Paris s’écrit 1er', () => {
  for (const [instant, attendu] of [
    ['2025-08-01', '1er août 2025'],
    ['2025-08-02', '2 août 2025'],
    ['2025-07-31T23:30:00Z', '1er août 2025'],
    ['2025-08-01T22:30:00Z', '2 août 2025'],
    ['2025-08-11', '11 août 2025'],
    ['2025-08-21', '21 août 2025'],
  ] as const) {
    it(`en français, ${instant} s’écrit « ${attendu} »`, () => {
      expect(pipesEn('fr').date.transform(instant)).toBe(attendu);
    });
  }

  it('écrit 1er dans le jour entier et le jour court', () => {
    const { jour } = pipesEn('fr');

    expect(jour.transform('2025-08-01')).toBe('vendredi 1er août 2025');
    expect(jour.transform('2025-08-01', 'court')).toBe('1er août');
    expect(jour.transform('2025-08-21', 'court')).toBe('21 août');
  });

  it('laisse l’anglais sans suffixe', () => {
    const { date, jour } = pipesEn('en');

    expect(date.transform('2025-08-01')).toBe('August 1, 2025');
    expect(jour.transform('2025-08-01', 'court')).toBe('Aug 1');
  });
});
