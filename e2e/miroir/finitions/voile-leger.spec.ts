import { expect, test } from '@playwright/test';
import { ORDINATEUR, ouvrirALaTaille, sansContenu, TELEPHONE } from '../../vitrine/ouvrir';

test.describe('QA-1 · le voile de lecture laisse voir l’image', () => {
  for (const [taille, support] of [
    [ORDINATEUR, '/'],
    [ORDINATEUR, '/projets'],
    [ORDINATEUR, '/projets/atlanticbike'],
    [TELEPHONE, '/projets/atlanticbike'],
  ] as const) {
    test(`QA-1 · ${support} en ${taille.width} px, jamais opaque`, async ({ page }) => {
      await sansContenu(page);
      await ouvrirALaTaille(page, support, taille);
      const voile = await page
        .locator(support === '/' ? '.ouverture .fixe' : 'app-asili-hero .hero')
        .evaluate((element) => getComputedStyle(element, '::before').backgroundImage);
      const forces = [...voile.matchAll(/rgba?\(([^)]+)\)/g)].map(([, valeurs]) =>
        Number(valeurs.split(',')[3] ?? 1),
      );

      expect(forces.length).toBeGreaterThan(1);
      expect(Math.max(...forces)).toBeLessThan(0.9);
      expect(Math.max(...forces)).toBeGreaterThan(0.5);
    });
  }
});
