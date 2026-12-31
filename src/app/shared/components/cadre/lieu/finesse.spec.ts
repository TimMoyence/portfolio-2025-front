import { Finesse } from './finesse';

describe('FIN-2 · la scène allège son image dès que l appareil peine', () => {
  const jouer = (duree: number, secondes: number, depart = 1.75): number => {
    const finesse = new Finesse(depart);
    for (let t = 0; t < secondes * 1000; t += duree) finesse.baisseApres(duree);
    return finesse.valeur;
  };

  for (const [images, duree] of [
    [3, 333],
    [5, 200],
    [10, 100],
  ]) {
    it(`FIN-2 · ${images} images par seconde : allégée au plus en quatre secondes`, () => {
      expect(jouer(duree, 4)).toBe(0.5);
    });
  }

  it('FIN-3 · toutes les images au-delà d une seconde : allégée au plus en huit secondes', () => {
    expect(jouer(1300, 8)).toBe(0.5);
  });

  it('FIN-3 · des images longues mêlées à de moins longues : allégée aussi', () => {
    const finesse = new Finesse(1.75);
    for (const duree of [1307, 1110, 283, 1059, 1217, 626]) finesse.baisseApres(duree);

    expect(finesse.valeur).toBe(0.5);
  });

  it('FIN-3 · des retours répétés sur l onglet ne coûtent aucune netteté', () => {
    const finesse = new Finesse(1.75);
    for (let i = 0; i < 1200; i += 1) finesse.baisseApres(i % 60 === 0 ? 10_000 : 16.7);

    expect(finesse.valeur).toBe(1.75);
  });

  it('FIN-2 · 40 images par seconde : jamais plus grossière que 0,8', () => {
    expect(jouer(25, 20)).toBeCloseTo(0.8, 5);
  });

  for (const duree of [8.3, 16.7, 20]) {
    it(`FIN-2 · image fluide en ${duree} ms : la netteté reste entière`, () => {
      expect(jouer(duree, 20)).toBe(1.75);
    });
  }

  it('FIN-2 · le retour sur l onglet ne coûte aucune netteté', () => {
    const finesse = new Finesse(1.75);
    for (const duree of [10_000, 60, 16.7, 16.7]) finesse.baisseApres(duree);

    expect(finesse.valeur).toBe(1.75);
  });

  it('FIN-2 · un à-coup isolé ne coûte aucune netteté', () => {
    const finesse = new Finesse(1.75);
    for (let i = 0; i < 600; i += 1) finesse.baisseApres(i % 100 === 0 ? 900 : 16.7);

    expect(finesse.valeur).toBe(1.75);
  });
});
