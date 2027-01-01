import type { BufferGeometry } from 'three';
import { formeDuTram, LONGUEUR_DU_TRAM } from './tram';

type Point = readonly [x: number, y: number, z: number];

const pointsDe = (forme: BufferGeometry): readonly Point[] => {
  const lieu = forme.getAttribute('position');
  return Array.from({ length: lieu.count }, (_, i) => [lieu.getX(i), lieu.getY(i), lieu.getZ(i)]);
};

const demiLargeur = (points: readonly Point[]): number =>
  Math.max(...points.map(([x]) => Math.abs(x)));

const avancee = (points: readonly Point[]): number => Math.max(...points.map(([, , z]) => z));

describe('TRM-1 · le tram a la silhouette d une rame, pas celle d une boîte', () => {
  const caisse = formeDuTram().caisse;
  const points = pointsDe(caisse);
  const bout = LONGUEUR_DU_TRAM / 2;

  it('TRM-1 · le nez s affine vers l avant, aux deux bouts', () => {
    const milieu = demiLargeur(points.filter(([, , z]) => Math.abs(z) < bout / 2));
    for (const sens of [1, -1]) {
      const nez = points.filter(([, , z]) => z * sens > bout - 0.12);

      expect(nez.length).toBeGreaterThan(0);
      expect(demiLargeur(nez)).toBeLessThan(milieu * 0.75);
    }
  });

  it('TRM-1 · le pare-brise est incliné : le toit recule derrière le bas du nez', () => {
    const bas = avancee(points.filter(([, y]) => y < 1));
    const haut = avancee(points.filter(([, y]) => y > 3.2));

    expect(bas - haut).toBeGreaterThan(1);
  });

  it('TRM-1 · le toit est arrondi', () => {
    const toit = demiLargeur(points.filter(([, y]) => y > 3.2));

    expect(toit).toBeLessThan(demiLargeur(points) * 0.8);
  });

  it('TRM-1 · la rame entière reste légère', () => {
    const { toiture } = formeDuTram();
    const triangles = [caisse, toiture].reduce(
      (somme, forme) => somme + (forme.index?.count ?? forme.getAttribute('position').count) / 3,
      0,
    );

    expect(triangles).toBeLessThan(6000);
  });
});
