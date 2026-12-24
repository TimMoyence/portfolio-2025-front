import { cadreDe, traitsDe } from './etoiles';

describe('MIE-1 · le tracé relie les étoiles dans l ordre', () => {
  for (const [trace, traits] of [
    [[], ''],
    [[0], 'M27 45'],
    [[0, 1, 0], 'M27 45L72 29L27 45'],
  ] as const) {
    it(`${trace.length} point(s) → « ${traits} »`, () => {
      expect(traitsDe(trace)).toBe(traits);
    });
  }
});

describe('MIE-4 · le cadre entoure les étoiles reliées, quel que soit leur ordre', () => {
  for (const [trace, cadre] of [
    [[0, 1, 2], '13 6 117 53'],
    [[2, 0, 1], '13 6 117 53'],
    [[0, 39, 7], '13 19 359 265'],
  ] as const) {
    it(`${trace.join(', ')} → « ${cadre} »`, () => {
      expect(cadreDe(trace)).toBe(cadre);
    });
  }
});
