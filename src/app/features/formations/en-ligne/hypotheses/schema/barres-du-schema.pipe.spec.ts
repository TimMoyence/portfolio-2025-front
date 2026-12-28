import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { monterAvecRouteur } from '../../../../../../testing/page/montage-page';
import { texteDe, textes } from '../../../../../../testing/texte/textes-dom';
import { BarresDuSchemaPipe } from './barres-du-schema.pipe';
import { SchemaComponent } from './schema.component';

function pipeEn(langue: string): BarresDuSchemaPipe {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: langue }] });
  return TestBed.runInInjectionContext(() => new BarresDuSchemaPipe());
}

describe('une barre se place sur son échelle et garde les décimales de l’étude', () => {
  it('89.0 → « 89,0 % » en français, « 89.0 » avec un point en anglais', () => {
    const schema = { unite: '%', barres: [{ nom: 'Après', valeur: '89.0' }] } as const;

    expect(pipeEn('fr').transform(schema)).toEqual([
      { nom: 'Après', valeur: '89,0\u00a0%', debut: 0, fin: 89, zero: undefined },
    ]);
    TestBed.resetTestingModule();

    expect(pipeEn('en').transform(schema)[0].valeur).toContain('89.0');
  });

  it('5 sur 6 → la barre se mesure au total, jamais à 100', () => {
    const [barre] = pipeEn('fr').transform({ barres: [{ nom: 'Modèles', valeur: '3', sur: 6 }] });

    expect(barre.valeur).toBe('3 sur 6');
    expect(barre.fin).toBe(50);
  });

  it('échelle de part et d’autre de zéro → un gain part à droite du zéro, une perte à gauche', () => {
    const [gain, perte] = pipeEn('fr').transform({
      signe: true,
      echelle: { min: -10, max: 10 },
      barres: [
        { nom: 'Gain', valeur: '5' },
        { nom: 'Perte', valeur: '-5' },
      ],
    });

    expect([gain.valeur, gain.debut, gain.fin, gain.zero]).toEqual(['+5', 50, 75, 50]);
    expect([perte.valeur, perte.debut, perte.fin, perte.zero]).toEqual(['−5', 25, 50, 50]);
  });

  it('le dessin est caché aux lecteurs d’écran, le nom et la valeur restent en texte', () => {
    const racine = monterAvecRouteur(SchemaComponent, {
      barres: [{ nom: 'Avant', valeur: '3 sur 6', debut: 0, fin: 50 }],
    }).nativeElement as HTMLElement;

    expect(texteDe(racine)).toBe('Avant 3 sur 6');
    expect(textes(racine, '[aria-hidden="true"]')).toEqual(['']);
  });
});
