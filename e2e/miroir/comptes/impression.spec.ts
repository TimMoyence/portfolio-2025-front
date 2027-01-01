import { expect, test } from '@playwright/test';
import { sansContenu } from '../../vitrine/ouvrir';

for (const chemin of ['/terms', '/privacy', '/offer']) {
  test(`IMP-1 · ${chemin} imprimée : rien de fixe ne se répète sur le texte`, async ({ page }) => {
    await sansContenu(page);
    await page.goto(chemin);
    await expect(page.locator('.cookie-banner')).toBeVisible();
    await page.emulateMedia({ media: 'print' });

    await expect(page.locator('.cookie-banner')).toBeHidden();
    const fixes = await page
      .locator('app-root')
      .evaluate((racine) =>
        [...racine.querySelectorAll('*')]
          .filter((e) => getComputedStyle(e).position === 'fixed' && e.checkVisibility())
          .map((e) => e.className),
      );
    expect(fixes).toEqual([]);
  });
}
