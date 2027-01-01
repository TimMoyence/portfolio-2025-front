import { expect, test } from '@playwright/test';
import { rapportDeContraste } from '../../../src/testing/rendu/contraste';
import { pixels } from '../finitions/reseau/fond';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';

test.describe('LEC-3 · un contour rentré se voit sur le fond de son bloc', () => {
  for (const chemin of ['/projets/musaium', '/projets/atlanticbike']) {
    test(`LEC-3 · ${chemin}, projet suivant`, async ({ page }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      await page.keyboard.press('Tab');
      const suivant = page.getByRole('link', { name: /^Projet suivant/ });
      await suivant.focus();
      await page
        .locator('app-ronde-des-projets')
        .evaluate((ronde) => ronde.scrollIntoView({ block: 'start', behavior: 'instant' }));

      const { vise, contour, trait, aCote } = await suivant.evaluate((bloc) => {
        const cadre = bloc.querySelector('.cadre')!;
        const { outlineColor, outlineStyle } = getComputedStyle(cadre);
        return {
          vise: bloc.matches(':focus-visible'),
          contour: outlineColor,
          trait: outlineStyle,
          aCote: [0.1, 0.5, 0.9].map((part) => {
            const { right, top, height } = cadre.getBoundingClientRect();
            return { x: right + 12, y: top + height * part, largeur: 1, hauteur: 1 };
          }),
        };
      });

      expect(vise).toBe(true);
      expect(trait).toBe('solid');
      for (const fond of await pixels(page, aCote)) {
        expect(rapportDeContraste(contour, fond)).toBeGreaterThanOrEqual(3);
      }
    });
  }
});
