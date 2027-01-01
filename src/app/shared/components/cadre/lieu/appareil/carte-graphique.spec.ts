import { peutMontrerLaTroisD } from './carte-graphique';

describe('LIEU-2 · la 3D ne s ouvre que sur une vraie carte graphique', () => {
  const avecLaCarte = (nom: string | null): void => {
    const contexte = nom && {
      RENDERER: 0,
      getExtension: () => null,
      getParameter: () => nom,
    };
    spyOn(HTMLCanvasElement.prototype, 'getContext').and.returnValue(contexte as never);
  };
  const dansUneFenetre = (etroite: boolean): void => {
    spyOn(window, 'matchMedia').and.returnValue({ matches: etroite } as MediaQueryList);
  };

  for (const [nom, attendu] of [
    ['Apple M3', true],
    ['ANGLE (NVIDIA GeForce RTX 3060)', true],
    ['Google SwiftShader', false],
    ['llvmpipe (LLVM 15)', false],
    ['Microsoft Basic Render Driver', false],
    [null, false],
  ] as const) {
    it(`LIEU-2 · ${nom ?? 'aucun WebGL2'} : ${attendu ? 'la scène' : 'la page à plat'}`, () => {
      dansUneFenetre(false);
      avecLaCarte(nom);

      expect(peutMontrerLaTroisD()).toBe(attendu);
    });
  }

  it('LIEU-2 · une bonne carte dans une fenêtre trop étroite pour le texte : la page à plat', () => {
    dansUneFenetre(true);
    avecLaCarte('Apple M3');

    expect(peutMontrerLaTroisD()).toBeFalse();
  });
});
