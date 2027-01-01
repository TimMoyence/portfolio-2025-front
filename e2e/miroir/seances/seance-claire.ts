import { expect, type Page } from '@playwright/test';
import { contrastesInsuffisants } from '../../../src/testing/texte/contrastes-insuffisants';
import { BLANC_FROID } from '../../palette/blanc-froid';
import { debordement } from '../../vitrine/ouvrir';

const ancienHabillage = (page: Page): Promise<readonly string[]> =>
  page.locator('main').evaluate((main) => {
    const ANCIENNES = [
      'rgb(246, 249, 252)',
      'rgb(238, 243, 248)',
      'rgb(39, 116, 101)',
      'rgb(28, 90, 80)',
      'rgb(79, 179, 162)',
      'rgb(230, 170, 70)',
    ];
    const descendants = (racine: ParentNode): Element[] =>
      [...racine.querySelectorAll('*')].flatMap((element) => [
        element,
        ...(element.shadowRoot === null ? [] : descendants(element.shadowRoot)),
      ]);
    const vernis = [main, ...descendants(main)].flatMap((element) => {
      const style = getComputedStyle(element);
      const teintes = [style.color, style.backgroundColor, style.borderLeftColor];
      const ombre = style.boxShadow !== 'none' && !style.boxShadow.includes('inset');
      const vernie =
        ombre ||
        style.backgroundImage.includes('radial-gradient') ||
        teintes.some((teinte) => ANCIENNES.includes(teinte));
      return vernie ? [element.getAttribute('class') ?? element.tagName.toLowerCase()] : [];
    });
    return [...new Set(vernis)];
  });

export async function exigerLaSeanceClaire(page: Page): Promise<void> {
  await expect(page.locator('html')).toHaveCSS('background-color', BLANC_FROID);
  expect(await ancienHabillage(page)).toEqual([]);
  expect(await page.locator('main').evaluate(contrastesInsuffisants)).toEqual([]);
  expect(await debordement(page)).toBeLessThanOrEqual(0);
}
