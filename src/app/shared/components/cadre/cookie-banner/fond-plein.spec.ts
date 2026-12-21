import { monterLeBandeau, oublierLeBandeau } from '../../../../../testing/dom/bandeau-monte';

const ALPHA_EXPLICITE = /(?:rgba\([^)]*,\s*|\/\s*)([\d.]+%?)\s*\)$/u;

function alphaDe(couleur: string): number {
  const alpha = ALPHA_EXPLICITE.exec(couleur)?.[1];
  if (alpha === undefined) {
    return 1;
  }
  return alpha.endsWith('%') ? Number.parseFloat(alpha) / 100 : Number.parseFloat(alpha);
}

describe('BAN-1 · le bandeau a un fond plein', () => {
  beforeEach(oublierLeBandeau);

  for (const theme of ['clair', 'nuit'] as const) {
    it(`thème ${theme}, bandeau affiché → fond d’alpha 1`, () => {
      const hote = document.createElement('div');
      hote.classList.toggle('theme-night', theme === 'nuit');
      document.body.append(hote);
      const { fixture, visible } = monterLeBandeau();
      hote.append(fixture.nativeElement as HTMLElement);

      expect(visible()).toBeTrue();
      const fond = getComputedStyle(
        (fixture.nativeElement as HTMLElement).querySelector('.cookie-banner') as HTMLElement,
      ).backgroundColor;
      expect(alphaDe(fond)).withContext(fond).toBe(1);
      hote.remove();
    });
  }
});
