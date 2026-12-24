import { AdressesTolerantes } from './adresses-tolerantes';

describe('MIE-3 · un fragment mal encodé reste lisible par le routeur', () => {
  const adresses = new AdressesTolerantes();

  for (const [adresse, fragment] of [
    ['/#constellation=%E0%A4%A', 'constellation=%E0%A4%A'],
    ['/?a=1#x%#y', 'x%#y'],
    ['/#guide%20titre', 'guide titre'],
    ['/projets', null],
  ] as const) {
    it(`${adresse} → ${fragment}`, () => {
      expect(adresses.parse(adresse).fragment).toBe(fragment);
    });
  }

  it('un chemin mal encodé reste refusé', () => {
    expect(() => adresses.parse('/%E0%A4%A#x')).toThrowError(URIError);
  });
});
