import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { monterAvecRouteur } from '../../../../../testing/page/montage-page';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import { VosChiffresComponent } from './vos-chiffres.component';

function saisieEn(langue: 'fr' | 'en') {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: langue }] });
  const fixture = monterAvecRouteur(VosChiffresComponent);
  const racine = fixture.nativeElement as HTMLElement;
  const champs = [...racine.querySelectorAll<HTMLInputElement>('.chiffres__champ input')];
  const lire = (): void => {
    racine.querySelector('button')?.click();
    fixture.detectChanges();
  };
  return {
    racine,
    lire,
    remplir: (...valeurs: readonly string[]): void => {
      valeurs.forEach((valeur, rang) => {
        champs[rang].value = valeur;
      });
      lire();
    },
    toucher: (rang: number): void => {
      champs[rang].dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    },
    choisir: (rang: number): void => {
      racine.querySelectorAll<HTMLInputElement>('input[type="radio"]')[rang]?.click();
      fixture.detectChanges();
    },
    coches: (): number => racine.querySelectorAll('input[type="radio"]:checked').length,
    texte: (selecteur: string): string => texteDe(racine.querySelector(selecteur)),
  };
}

describe('REF-3 · le résultat, le choix et le conseil suivent la saisie', () => {
  it('un champ corrigé après lecture → le taux et le choix d’avant disparaissent aussitôt', () => {
    const saisie = saisieEn('fr');
    saisie.remplir('1000', '200', '2');

    expect(saisie.texte('.chiffres__taux')).toBe('20\u00a0%');

    saisie.toucher(1);

    expect(saisie.racine.querySelector('.chiffres__taux')).toBeNull();
    expect(textes(saisie.racine, '.chiffres__diagnostic')).toEqual([]);
  });

  it('diagnostic choisi puis mêmes chiffres relus → même taux, plus rien de coché, plus de conseil', () => {
    const saisie = saisieEn('fr');
    saisie.remplir('1 540', '4', '3');
    saisie.choisir(2);

    expect(saisie.coches()).toBe(1);
    expect(saisie.texte('.chiffres__conseil')).toBe('Le titre, puis la description.');

    saisie.lire();

    expect(saisie.texte('.chiffres__taux')).toBe('0,3\u00a0%');
    expect(saisie.coches()).toBe(0);
    expect(saisie.texte('.chiffres__conseil')).toBe('');

    saisie.choisir(2);

    expect(saisie.texte('.chiffres__conseil')).toBe('Le titre, puis la description.');
  });

  it('en anglais, « 2,930 » impressions, comme la formation l’écrit → lues comme 2 930', () => {
    const saisie = saisieEn('en');
    saisie.remplir('2,930', '29', '10.7');

    expect(saisie.texte('[role="alert"]')).toBe('');
    expect(saisie.texte('.chiffres__taux')).toContain('1');
  });

  for (const [langue, impressions] of [
    ['fr', '2,930'],
    ['en', '12,5'],
    ['en', '2,93'],
  ] as const) {
    it(`en ${langue}, « ${impressions} » impressions → refusé, jamais deviné`, () => {
      const saisie = saisieEn(langue);
      saisie.remplir(impressions, '1', '3');

      expect(saisie.texte('[role="alert"]')).toBe('Indiquez un nombre entier d’impressions.');
      expect(saisie.racine.querySelector('.chiffres__taux')).toBeNull();
    });
  }

  it('0 impression, 0 clic, position 0 → jamais montrée, sans réclamer la position', () => {
    const saisie = saisieEn('fr');
    saisie.remplir('0', '0', '0');

    expect(saisie.texte('.chiffres__resultat')).toBe('Google n’a pas encore montré cette page.');
    expect(saisie.texte('[role="alert"]')).toBe('');
  });
});
