import { expect, type Locator, type Page } from '@playwright/test';
import { contrastesInsuffisants } from '../../../src/testing/texte/contrastes-insuffisants';
import { NUIT } from '../../palette/nuit';
import { attendreAngular, debordement } from '../../vitrine/ouvrir';
import { enLecture, exigerLaLectureClaire } from '../vitrine/lecture';

export const JETON = 'a'.repeat(64);

export async function exigerLeNouvelHabillage(page: Page, service: Locator): Promise<void> {
  await attendreAngular(page);
  await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
  await exigerLaLectureClaire(page);
  await expect(enLecture(page).filter({ has: service })).toHaveCount(1);
  await expect(service).toBeVisible();
  expect(await page.locator('main').evaluate(contrastesInsuffisants)).toEqual([]);
  expect(await debordement(page)).toBeLessThanOrEqual(0);
}
