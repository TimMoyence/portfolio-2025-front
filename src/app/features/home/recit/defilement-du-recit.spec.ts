import { opaciteDuTexte, vueAuDefilement } from './defilement-du-recit';

const CHAPITRES = [
  { debut: 0, fin: 600 },
  { debut: 1400, fin: 2300 },
  { debut: 9000, fin: 9800 },
];

describe('ACC-1 · le défilement place le visiteur dans le récit', () => {
  it('ACC-1 · dans un chapitre, la lecture avance de 0 à 1', () => {
    expect(vueAuDefilement(CHAPITRES, 0, 800)).toEqual({ chapitre: 0, passage: 0, lecture: 0 });
    expect(vueAuDefilement(CHAPITRES, 300, 800)).toEqual({ chapitre: 0, passage: 0, lecture: 0.5 });
  });

  it('ACC-1 · entre deux chapitres, le passage avance de 0 à 1', () => {
    expect(vueAuDefilement(CHAPITRES, 1000, 800)).toEqual({
      chapitre: 0,
      passage: 0.5,
      lecture: 1,
    });
  });

  it('ACC-1 · sous la lecture claire, le dernier chapitre se prépare juste avant d’arriver', () => {
    expect(vueAuDefilement(CHAPITRES, 5000, 800).passage).toBe(0);
    expect(vueAuDefilement(CHAPITRES, 7900, 800).passage).toBe(1);
  });

  it('ACC-1 · un rebond au-dessus de la page ou sous sa fin reste dans le récit', () => {
    expect(vueAuDefilement(CHAPITRES, -80, 800)).toEqual({ chapitre: 0, passage: 0, lecture: 0 });
    expect(vueAuDefilement(CHAPITRES, 12_000, 800)).toEqual({
      chapitre: 2,
      passage: 0,
      lecture: 1,
    });
  });

  it('ACC-1 · le texte est plein à l’arrêt et s’efface en quittant l’écran', () => {
    expect(opaciteDuTexte(-300, 1200, 800)).toBe(1);
    expect(opaciteDuTexte(400, 1600, 800)).toBe(0);
    expect(opaciteDuTexte(-1000, 700, 800)).toBeCloseTo(0.7);
  });
});
