import { expect, type Locator, type Page } from '@playwright/test';
import { attendreAngular } from '../../vitrine/ouvrir';

export async function ouvrirLEtape(page: Page, numero: number): Promise<Locator> {
  await attendreAngular(page);
  await page.evaluate((cible) => {
    location.hash = `etape-${cible}`;
  }, numero);
  const etape = page.locator(`[data-etape="${numero}"]`);
  await expect(page.locator('[data-etape]:not([hidden])')).toHaveCount(1);
  await expect(etape).toBeVisible();
  await page.evaluate(() => new Promise((resoudre) => setTimeout(resoudre)));
  return etape;
}

export async function surChaqueEtape(
  page: Page,
  jouer: (etape: Locator) => Promise<void>,
): Promise<void> {
  const total = await page.locator('[data-etape]').count();
  expect(total).toBeGreaterThan(1);
  for (let numero = 1; numero <= total; numero += 1) await jouer(await ouvrirLEtape(page, numero));
}

export async function suivreVersLAtelier(page: Page): Promise<void> {
  const etape = page.locator('[data-etape]', { has: page.locator('#atelier-reponse') });
  await ouvrirLEtape(page, Number(await etape.getAttribute('data-etape')));
}
