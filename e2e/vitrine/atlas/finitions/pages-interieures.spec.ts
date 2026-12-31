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
  test(`INT-4 · ${taille.width} px : le menu se réduit quand la page défile, puis revient`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/offer', taille);
    const enHaut = await hauteurDuMenu(page);
    await page.evaluate(() => scrollTo(0, 600));

    await expect.poll(() => hauteurDuMenu(page)).toBeLessThanOrEqual(64);
    const bouton = (await page.locator('.asili-burger').boundingBox())!;
    expect(Math.min(bouton.width, bouton.height)).toBeGreaterThanOrEqual(44);
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(() => hauteurDuMenu(page)).toBe(enHaut);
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
    await page.evaluate(() => scrollTo(0, 500));

    const ecart = async (): Promise<number> => {
      const repere = (await page.locator('app-repere').boundingBox())!;
      return Math.abs(repere.y - (await hauteurDuMenu(page)));
    };

    await expect(page.locator('nav.asili-nav')).toHaveClass(/scrolled/);
    expect(await ecart()).toBeLessThanOrEqual(1);
  });
}
