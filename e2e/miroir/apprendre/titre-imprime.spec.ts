import { expect, test } from '@playwright/test';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';

test.describe('LEC-2 · une page imprimée porte son titre, où que l’on en soit', () => {
  for (const chemin of ['/offer', '/formations']) {
    test(`LEC-2 · ${chemin}, imprimée depuis le bas de la page`, async ({ page }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      const tete = page.locator('.hero-texte');
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await expect(tete).toHaveCSS('opacity', '0');

      await page.emulateMedia({ media: 'print' });

      await expect(tete).toHaveCSS('opacity', '1');
      await expect(tete.getByRole('heading', { level: 1 })).toBeVisible();
    });
  }
});
