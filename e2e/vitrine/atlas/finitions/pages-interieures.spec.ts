import { expect, test, type Page } from '@playwright/test';

import {
  ETROIT,
  ORDINATEUR,
  TELEPHONE,
  ouvrirALaTaille,
  sansAnimationNiContenu,
} from '../../ouvrir';

const hauteurDuMenu = (page: Page): Promise<number> =>
  page.locator('nav.asili-nav').evaluate((menu) => Math.round(menu.getBoundingClientRect().height));

sansAnimationNiContenu();

for (const taille of [TELEPHONE, ETROIT]) {
  test(`INT-4 · ${taille.width} px : le menu reste bas, son bouton se touche`, async ({ page }) => {
    await ouvrirALaTaille(page, '/offer', taille);
    await page.evaluate(() => scrollTo(0, 600));

    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
    expect(await hauteurDuMenu(page)).toBeLessThanOrEqual(64);
    const bouton = (await page.locator('.asili-burger').boundingBox())!;
    expect(Math.min(bouton.width, bouton.height)).toBeGreaterThanOrEqual(44);
  });
}

for (const taille of [
  TELEPHONE,
  { width: 768, height: 1024 },
  { width: 1023, height: 900 },
  { width: 1024, height: 900 },
  ORDINATEUR,
]) {
  test(`INT-4 · formation à ${taille.width} px : le repère collé touche le menu`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/formations/prompt-grand-public', taille);
    await page.evaluate(() => scrollTo(0, 700));

    const ecart = async (): Promise<number> => {
      const repere = (await page.locator('app-repere').boundingBox())!;
      return Math.abs(repere.y - (await hauteurDuMenu(page)));
    };

    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
    expect(await ecart()).toBeLessThanOrEqual(1);
  });
}
