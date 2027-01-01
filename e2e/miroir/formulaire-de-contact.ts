import type { Page } from '@playwright/test';

export async function remplir(page: Page): Promise<void> {
  await page.locator('#besoin').selectOption('creer');
  await page.locator('main form input[type="radio"]').first().check();
  await page.locator('#firstName').fill('Camille');
  await page.locator('#lastName').fill('Durand');
  await page.locator('#email').fill('camille@exemple.fr');
  await page.locator('#message').fill('Un site pour mon atelier de reliure.');
  await page.locator('main form input[name="terms"]').check();
}

export const envoyer = (page: Page): Promise<void> =>
  page.locator('main form button[type="submit"]').click();
