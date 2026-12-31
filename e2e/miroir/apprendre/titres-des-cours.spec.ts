import { expect } from '@playwright/test';
import { test } from '../../taille-du-texte/navigateur-regle';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';

test.describe('APP-2 · le texte d’un cours tient dans sa colonne', () => {
  for (const [taille, largeur] of [
    [16, 320],
    [20, 320],
    [24, 390],
    [24, 900],
  ] as const) {
    test(`APP-2 · navigateur à ${taille} px, écran de ${largeur} px`, async ({ enTexteDe }) => {
      const { lus, debords } = await enTexteDe(taille, async (page) => {
        await sansContenu(page);
        await page.setViewportSize({ width: largeur, height: 800 });
        await ouvrir(page, '/formations/cours');
        await expect(page.locator('.formation--live')).toHaveCount(21);
        await page.evaluate(() => document.fonts.ready);
        return page.locator('.formation--live').evaluateAll((cours) => {
          const textes = cours.flatMap((ligne) => [...ligne.querySelectorAll('h3, p, a, summary')]);
          return {
            lus: textes.length,
            debords: textes
              .filter((texte) => texte.scrollWidth > texte.clientWidth + 1 && texte.clientWidth > 0)
              .map((texte) => texte.textContent?.trim()),
          };
        });
      });

      expect(lus).toBeGreaterThan(80);
      expect(debords).toEqual([]);
    });
  }
});
