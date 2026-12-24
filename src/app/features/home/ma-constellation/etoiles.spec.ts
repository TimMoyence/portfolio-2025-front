import { traitsDe } from './etoiles';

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
