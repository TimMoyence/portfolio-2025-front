import { ANNEAU } from './figures';
import { avancer, creerLeMonde, type DemandeDessinee, type PlaceDansLEcran } from './scene';

const PERSEE = ANNEAU.findIndex(({ nom }) => nom === 'Persée');
const place: PlaceDansLEcran = {
  figure: PERSEE,
  section: 'probleme',
  boite: { left: 0, top: 0, width: 412, height: 823 },
};
const contour: DemandeDessinee = {
  cle: 'carte',
  sommets: Array.from({ length: 16 }, (_, index) => ({ x: 20 * index, y: 100 })),
};
const creer = () => creerLeMonde(412, 823, 0, () => 0.5);

describe('NUI-3 · ce qui naît sur une image tardive se forme quand même progressivement', () => {
  it('NUI-3 · Persée arrive après 0,5 s sans image : ses étoiles et son tracé commencent à peine', () => {
    const monde = creer();

    avancer(monde, [], place, 0.5, false);

    expect(monde.ciel.etoiles.length).toBe(23);
    expect(Math.max(...monde.ciel.etoiles.map(({ opacite }) => opacite))).toBeLessThan(0.2);
    expect(monde.ciel.trace).toBeLessThan(0.05);

    avancer(monde, [], place, 0.5, false);
    expect(Math.min(...monde.ciel.etoiles.map(({ opacite }) => opacite))).toBe(1);
  });

  it('NUI-3 · un point né pour un contour est encore éteint à sa première image, même tardive', () => {
    const monde = creer();

    avancer(monde, [contour], undefined, 0.5, false);
    const nes = monde.champ.formes[0].points.filter(({ ne }) => ne);
    expect(nes.length).toBeGreaterThan(0);
    expect(nes.map(({ opacite }) => opacite)).toEqual(nes.map(() => 0));

    avancer(monde, [contour], undefined, 0.5, false);
    expect(nes.map(({ opacite }) => opacite)).toEqual(nes.map(() => 1));
  });

  it('NUI-3 · un clic après 0,5 s sans image : l onde part du clic, elle n a pas déjà tout traversé', () => {
    const monde = creer();
    const onde = { x: 0, y: 0, age: 0, poussees: new Set<number>() };
    monde.ondes.push(onde);

    avancer(monde, [], undefined, 0.5, false);

    expect(onde.age).toBeLessThan(0.1);
  });

  it('NUI-3 · avec « réduire », Persée et le contour sont entiers dès la première image', () => {
    const monde = creer();

    avancer(monde, [contour], place, 0, true);

    expect(monde.ciel.trace).toBe(1);
    expect(monde.ciel.etoiles.every(({ opacite }) => opacite === 1)).toBeTrue();
    expect(monde.champ.formes[0].points.every(({ opacite }) => opacite === 1)).toBeTrue();
  });
});
