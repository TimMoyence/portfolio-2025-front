import { expect, type Page } from '@playwright/test';
import { teintesChaudes } from '../../src/testing/rendu/teintes-chaudes';

export const BLANC_FROID = 'rgb(246, 249, 252)';

export const teintesDeLaPage = (page: Page): Promise<readonly string[]> =>
  page.locator('html').evaluate(teintesChaudes);

export async function exigerLeBlancFroid(page: Page): Promise<void> {
  await expect(page.locator('html')).toHaveCSS('background-color', BLANC_FROID);
  expect(await teintesDeLaPage(page)).toEqual([]);
}
