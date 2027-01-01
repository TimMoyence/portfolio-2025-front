import { expect, test } from '@playwright/test';
import { attendreAngular, ouvrir, ouvrirLeTiroir, sansContenu } from '../../vitrine/ouvrir';

test.describe('LIEU-9 · ouvert, le menu du téléphone occupe seul l écran', () => {
  test.beforeEach(({ page }) => sansContenu(page));

  test('LIEU-9 · la page ne défile pas dessous, et garde sa place une fois le menu fermé', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await ouvrir(page, '/offer');
    await attendreAngular(page);
    await page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));
    await ouvrirLeTiroir(page);
    await page.mouse.move(200, 400);
    await page.mouse.wheel(0, 900);
    await page.keyboard.press('Escape');
    await expect(page.locator('.asili-nav.ouvert')).toHaveCount(0);
    await page.mouse.wheel(0, 100);

    await expect.poll(() => page.evaluate(() => scrollY)).toBe(700);
  });

  test('LIEU-9 · téléphone couché : aucun lien ne passe sous le logo', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await ouvrir(page, '/offer');
    await attendreAngular(page);
    await ouvrirLeTiroir(page);
    await page.locator('.asili-nav__links a').last().scrollIntoViewIfNeeded();
    const dessous = await page.locator('.asili-nav a.asili-logo').evaluate((logo) => {
      const { left, top, width, height } = logo.getBoundingClientRect();
      return document
        .elementsFromPoint(left + width / 4, top + height / 2)
        .filter((element) => element.closest('.asili-nav__links') !== null).length;
    });

    expect(dessous).toBe(0);
  });
});
