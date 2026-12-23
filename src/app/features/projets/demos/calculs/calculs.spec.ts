import { assembler } from './assemblage';
import { deviser } from './devis';
import { enEuros, enPourcentage, lireNombre } from './nombres';
import { calculerLaRentabilite } from './rentabilite';

const simple = (texte: string): string => texte.replace(/\s/g, ' ');

describe('RCT · lire et écrire un nombre', () => {
  for (const [saisie, fr, en] of [
    ['', null, null],
    ['  ', null, null],
    ['12 000', 12000, 12000],
    ['12\u202f000', 12000, 12000],
    ['12,5', 12.5, Number.NaN],
    ['12.5', 12.5, 12.5],
    ['12,000', 12, 12000],
    ['1,234,567.5', Number.NaN, 1234567.5],
    ['−5', -5, -5],
    ['-0', 0, 0],
    ['1e3', Number.NaN, Number.NaN],
    ['abc', Number.NaN, Number.NaN],
    ['9'.repeat(400), Number.NaN, Number.NaN],
  ] as const) {
    it(`« ${saisie.slice(0, 12)} » : ${fr} en français, ${en} en anglais`, () => {
      expect(lireNombre(saisie, 'fr')).toEqual(fr);
      expect(lireNombre(saisie, 'en')).toEqual(en);
    });
  }

  it('les euros gardent deux décimales seulement s il y a des centimes, avec un vrai signe moins', () => {
    expect(simple(enEuros(6000, 'fr'))).toBe('6 000 €');
    expect(simple(enEuros(-2000, 'fr'))).toBe('−2 000 €');
    expect(simple(enEuros(4.5, 'fr'))).toBe('4,50 €');
    expect(simple(enEuros(-0.001, 'fr'))).toBe('0 €');
    expect(enEuros(-2000, 'en')).toBe('−€2,000');
  });

  it('un pourcentage porte toujours une décimale', () => {
    expect(simple(enPourcentage(1, 'fr'))).toBe('100,0 %');
    expect(simple(enPourcentage(-0.1111, 'fr'))).toBe('−11,1 %');
    expect(simple(enPourcentage(-0.0001, 'fr'))).toBe('0,0 %');
  });
});

describe('RCT-2 · assembler deux lots', () => {
  it('RCT-2 · rend le volume, ce qui est pris et ce qui reste', () => {
    expect(assembler({ A: 120, B: 80 })).toEqual({
      volume: 200,
      pris: { A: 120, B: 80 },
      restes: { A: 180, B: 120 },
    });
  });

  it('RCT-2 · refuse dans l ordre : format, dépassement, nombre de lots', () => {
    expect(assembler({ A: 301, B: 12.5 })).toEqual({ refus: 'format', lot: 'B' });
    expect(assembler({ A: Number.NaN, B: 80 })).toEqual({ refus: 'format', lot: 'A' });
    expect(assembler({ A: 301, B: null })).toEqual({ refus: 'depassement', lot: 'A' });
    expect(assembler({ A: 120, B: null })).toEqual({ refus: 'un-seul-lot' });
  });
});

describe('RCT-4 · calculer un devis', () => {
  it('RCT-4 · compte les deux jours de bout, même au changement d heure', () => {
    expect(deviser(2, '2027-07-12', '2027-07-14')).toEqual({ velos: 2, jours: 3, total: 90 });
    expect(deviser(1, '2027-10-30', '2027-11-01')).toEqual({ velos: 1, jours: 3, total: 45 });
  });

  it('RCT-4 · une année à cinq chiffres compte encore des jours entiers', () => {
    expect(deviser(2, '9999-12-31', '10000-01-01')).toEqual({ velos: 2, jours: 2, total: 60 });
  });

  it('RCT-4 · refuse dans l ordre : vélos, dates, ordre des dates', () => {
    expect(deviser(11, '', '')).toEqual({ refus: 'velos' });
    expect(deviser(Number.NaN, '2027-07-12', '2027-07-14')).toEqual({ refus: 'velos' });
    expect(deviser(2, '2027-07-12', '')).toEqual({ refus: 'dates' });
    expect(deviser(2, '2027-07-12', '2027-07-11')).toEqual({ refus: 'ordre' });
  });
});

describe('RCT-5 · calculer une rentabilité', () => {
  it('RCT-5 · résultat et marge, sans marge quand rien n est vendu', () => {
    expect(calculerLaRentabilite({ prestations: 40, prix: 450, charges: 20000 })).toEqual({
      ventes: 18000,
      charges: 20000,
      resultat: -2000,
      marge: -2000 / 18000,
    });
    expect(calculerLaRentabilite({ prestations: 0, prix: 450, charges: 12000 })).toEqual(
      jasmine.objectContaining({ resultat: -12000, marge: null }),
    );
  });

  it('RCT-5 · nomme l hypothèse refusée', () => {
    const base = { prestations: 40, prix: 450, charges: 0 };

    expect(calculerLaRentabilite({ ...base, charges: null })).toEqual({
      refus: 'positif',
      champ: 'charges',
    });
    expect(calculerLaRentabilite({ ...base, prestations: 1.5 })).toEqual({
      refus: 'entier',
      champ: 'prestations',
    });
    expect(calculerLaRentabilite({ ...base, prestations: lireNombre('1,23456', 'fr') })).toEqual({
      refus: 'entier',
      champ: 'prestations',
    });
    expect(calculerLaRentabilite({ ...base, prix: 0 })).toEqual({ refus: 'prix', champ: 'prix' });
  });
});
