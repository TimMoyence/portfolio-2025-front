import { expect, test } from '@playwright/test';
import { attendreAngular, sansContenu } from '../../vitrine/ouvrir';

test.use({ viewport: { width: 375, height: 664 } });

test('CAT-3 · le filtre montre sa première carte et garde le bandeau', async ({ page }) => {
  await sansContenu(page);
  await page.goto('/formations');
  await attendreAngular(page);
  const bandeau = page.locator('.cookie-banner');
  await expect(bandeau).toBeVisible();

  await page
    .getByRole('group')
    .getByRole('button', { name: /^Décideurs/u })
    .click();
  const premiere = page.locator('section[aria-labelledby] .formation').first();
  await expect(premiere.getByRole('link').first()).toHaveAttribute(
    'href',
    '/formations/prompt-decideurs',
  );
  const placeDeLaCarte = (): Promise<string> =>
    page.evaluate(() => {
      const haut = (selecteur: string): number =>
        document.querySelector(selecteur)?.getBoundingClientRect().top ?? Number.NaN;
      const carte = haut('section[aria-labelledby] .formation');
      const basDeLEnTete =
        document.querySelector('.asili-nav')?.getBoundingClientRect().bottom ?? 0;
      const hautDuBandeau = haut('.cookie-banner');
      if (carte < basDeLEnTete) return `sous l’en-tête : ${carte} < ${basDeLEnTete}`;
      if (carte >= hautDuBandeau) return `sous le bandeau : ${carte} ≥ ${hautDuBandeau}`;
      return 'entre l’en-tête et le bandeau';
    });

  await expect.poll(placeDeLaCarte).toBe('entre l’en-tête et le bandeau');
  await expect(bandeau).toBeVisible();
});
