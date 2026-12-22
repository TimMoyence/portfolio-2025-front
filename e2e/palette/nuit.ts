import type { Page, Route } from '@playwright/test';
import { zAuthResponseDto } from '../../contrat/zod.gen';
import { buildAuthSession, buildAuthUser } from '../../src/testing/factories/auth.factory';
import { intercepterApi, servirJson, servirSansContenu } from '../fixtures';

export const NUIT = 'rgb(7, 12, 22)';

export const servirLaSession = (page: Page, emailVerified: boolean): Promise<void> => {
  const session = buildAuthSession({ user: buildAuthUser({ emailVerified }) });
  return intercepterApi(page, (route: Route, chemin: string) =>
    chemin.endsWith('/auth/refresh')
      ? servirJson(route, zAuthResponseDto, session)
      : servirSansContenu(route),
  );
};

export const revenirAlAccueil = async (page: Page): Promise<void> => {
  await page.locator('.asili-nav a.asili-logo').click();
  await page.locator('.hero h1').waitFor();
};

export const basDuMenu = (page: Page): Promise<number> =>
  page.locator('nav.asili-nav').evaluate((menu) => menu.getBoundingClientRect().bottom);

export const defilerA = (page: Page, y: number): Promise<void> =>
  page.evaluate((haut) => scrollTo({ top: haut, behavior: 'instant' }), y);

export const fondsAuBordGauche = (page: Page, jusqua: number): Promise<readonly string[]> =>
  page.evaluate((bas) => {
    const fondA = (y: number): string => {
      for (const element of document.elementsFromPoint(3, y)) {
        const fond = getComputedStyle(element).backgroundColor;
        if (element.closest('nav.asili-nav, app-cookie-banner') === null && fond.startsWith('rgb('))
          return fond;
      }
      return 'aucun fond';
    };
    const fonds = new Set<string>();
    for (let y = 0; y < bas; y += 2) fonds.add(fondA(y));
    return [...fonds];
  }, jusqua);
