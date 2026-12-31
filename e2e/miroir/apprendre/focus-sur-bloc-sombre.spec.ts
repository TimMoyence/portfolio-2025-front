import { expect, test } from '@playwright/test';
import { rapportDeContraste } from '../../../src/testing/rendu/contraste';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';

test.describe('LEC-3 · un contour rentré se voit sur le fond de son bloc', () => {
  for (const chemin of ['/projets/musaium', '/projets/atlanticbike']) {
    test(`LEC-3 · ${chemin}, projet suivant`, async ({ page }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      await page.keyboard.press('Tab');
      const suivant = page.locator('.papier a.suivante');
      await suivant.focus();

      const { vise, contour, trait, fond } = await suivant.evaluate((bloc) => {
        const { outlineColor, outlineStyle, backgroundColor } = getComputedStyle(bloc);
        return {
          vise: bloc.matches(':focus-visible'),
          contour: outlineColor,
          trait: outlineStyle,
          fond: backgroundColor,
        };
      });

      expect(vise).toBe(true);
      expect(trait).toBe('solid');
      expect(rapportDeContraste(contour, fond)).toBeGreaterThanOrEqual(3);
    });
  }
});
