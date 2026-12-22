import type { Page } from '@playwright/test';

export const PAGES_A_HEROS = [
  '/',
  '/offer',
  '/contact',
  '/projets',
  '/growth-audit',
  '/presentation',
  '/articles',
] as const;

export const tailleDe = (page: Page, selecteur: string): Promise<number> =>
  page
    .locator(selecteur)
    .first()
    .evaluate((element) => Math.round(parseFloat(getComputedStyle(element).fontSize) * 100) / 100);
