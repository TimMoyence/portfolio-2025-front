import { expect, type Locator, type Page, type Route } from '@playwright/test';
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

const fondsAuxPoints = (
  page: Page,
  points: readonly (readonly [number, number])[],
): Promise<readonly string[]> =>
  page.evaluate(
    (vus) =>
      vus.map(([x, y]) => {
        for (const element of document.elementsFromPoint(x, y)) {
          const fond = getComputedStyle(element).backgroundColor;
          if (
            element.closest('nav.asili-nav, app-cookie-banner') === null &&
            fond.startsWith('rgb(')
          )
            return fond;
        }
        return 'aucun fond';
      }),
    points,
  );

export const fondA = async (page: Page, x: number, y: number): Promise<string> =>
  (await fondsAuxPoints(page, [[x, y]]))[0];

export const fondsAuBordGauche = async (page: Page, jusqua: number): Promise<readonly string[]> => [
  ...new Set(
    await fondsAuxPoints(
      page,
      Array.from({ length: Math.ceil(jusqua / 2) }, (_, rang) => [3, rang * 2] as const),
    ),
  ),
];

export const ouvrirLeMenuFormation = async (page: Page): Promise<Locator> => {
  await page.locator('.asili-nav__links .asili-nav__trigger').focus();
  await page.keyboard.press('Enter');
  const panneau = page.locator('.asili-nav__links .asili-dropdown');
  await expect(panneau).toHaveCSS('opacity', '1');
  return panneau;
};
