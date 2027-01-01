import { expect } from '@playwright/test';
import { test } from '../../taille-du-texte/navigateur-regle';
import { debordement, ouvrir, sansContenu } from '../../vitrine/ouvrir';

const PAGES = [
  '/',
  '/projets',
  '/projets/atlanticbike',
  '/offer',
  '/formations',
  '/articles',
  '/presentation',
  '/contact',
  '/growth-audit',
];

test.describe('TXT-2 · en très gros texte, aucune page de la vitrine ne déborde', () => {
  for (const chemin of PAGES) {
    test(`TXT-2 · ${chemin}, texte à 32 px sur 320 px de large`, async ({ enTexteDe }) => {
      const depassement = await enTexteDe(
        32,
        async (page) => {
          await sansContenu(page);
          await ouvrir(page, chemin);
          await page.evaluate(() => document.fonts.ready);
          return debordement(page);
        },
        { viewport: { width: 320, height: 800 } },
      );

      expect(depassement).toBe(0);
    });
  }
});
