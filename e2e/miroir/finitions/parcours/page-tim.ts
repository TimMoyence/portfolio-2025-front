import { expect, type Locator, type Page } from '@playwright/test';
import { baseAnglaise } from '../../../porte-ssr';
import { attendreAngular, sansContenu } from '../../../vitrine/ouvrir';

export const jalon = (page: Page, titre: string): Locator =>
  page
    .locator('.parcours li')
    .filter({ has: page.getByRole('heading', { level: 4, name: titre, exact: true }) });

export async function ouvrirTim(page: Page): Promise<void> {
  await sansContenu(page);
  await page.goto('/presentation');
  await attendreAngular(page);
}

export async function ouvrirTimEnAnglais(page: Page): Promise<void> {
  expect(baseAnglaise, 'le rendu anglais doit être fourni').not.toBe('');
  await sansContenu(page);
  await page.goto(`${baseAnglaise}/en/presentation`);
  await attendreAngular(page);
}
