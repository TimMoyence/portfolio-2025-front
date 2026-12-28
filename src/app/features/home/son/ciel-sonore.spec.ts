import { jouerLeCiel } from './ciel-sonore';

describe('SON-1 · le son du ciel', () => {
  it('SON-1 · monte sans saturer, puis se tait et ferme son contexte', async () => {
    const seconde = 8000;
    const rendu = new OfflineAudioContext(1, 5 * seconde, seconde);
    const fermer = jasmine.createSpy('close');
    const contexte = Object.assign(rendu, { close: fermer }) as unknown as AudioContext;
    const eteindre = jouerLeCiel(contexte);
    const pause = rendu.suspend(4).then(() => {
      eteindre();
      return rendu.resume();
    });
    const onde = (await rendu.startRendering()).getChannelData(0);
    await pause;
    const crete = (debut: number, fin: number): number =>
      Math.max(...onde.slice(debut * seconde, fin * seconde).map(Math.abs));

    expect(crete(0, 0.05)).toBeLessThan(0.02);
    expect(crete(2, 4)).toBeGreaterThan(0.02);
    expect(crete(0, 5)).toBeLessThan(0.5);
    expect(crete(4.45, 5)).toBe(0);
    expect(fermer).toHaveBeenCalledTimes(1);
  });
});
