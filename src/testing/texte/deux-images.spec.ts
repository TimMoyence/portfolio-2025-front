import { empreinteSurDeuxImages, uneImage } from './deux-images';

describe('uneImage', () => {
  it('rend les images d une page immobile sans attendre la cadence de l écran, 60 par seconde', async () => {
    const depart = performance.now();
    for (let image = 0; image < 60; image += 1) {
      await uneImage();
    }

    expect(performance.now() - depart).toBeLessThan(500);
  });
});

describe('empreinteSurDeuxImages', () => {
  const lire = (mesures: readonly string[]): string[] => {
    let rang = 0;
    const empreinte = empreinteSurDeuxImages(() => mesures[rang++] ?? '');
    return mesures.map(() => empreinte());
  };

  it('reste la même tant que la mise en page alterne entre deux états', () => {
    const lues = lire(['A', 'B', 'A', 'B', 'A']);

    expect(new Set(lues.slice(1)).size).toBe(1);
  });

  it('reste la même quand la mise en page ne bouge plus', () => {
    const lues = lire(['A', 'A', 'A']);

    expect(new Set(lues).size).toBe(1);
  });

  it('change à chaque nouvel état, tant que la mise en page se déplace', () => {
    const lues = lire(['A', 'B', 'C', 'D']);

    expect(new Set(lues).size).toBe(4);
  });
});
