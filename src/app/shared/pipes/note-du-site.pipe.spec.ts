import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoteDuSitePipe } from './note-du-site.pipe';

function pipeEn(locale: string): NoteDuSitePipe {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] });
  return TestBed.runInInjectionContext(() => new NoteDuSitePipe());
}

describe('NoteDuSitePipe', () => {
  it('écrit une note avec deux décimales et une virgule en français', () => {
    const pipe = pipeEn('fr');

    expect(pipe.transform('0.9')).toBe('0,90');
    expect(pipe.transform('0')).toBe('0,00');
    expect(pipe.transform('1')).toBe('1,00');
  });

  it('écrit la même note avec un point en anglais', () => {
    expect(pipeEn('en').transform('0.87')).toBe('0.87');
  });
});
