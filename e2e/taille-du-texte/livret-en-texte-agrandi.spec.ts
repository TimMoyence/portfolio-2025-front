import { expect, type Page } from '@playwright/test';
import {
  COURS,
  imprimerEnFenetreLarge,
  miseEnPageStable,
  type Vue,
} from '../impression/livret-imprime';
import { test } from './navigateur-regle';

const taillesDesTextes = (page: Page): Promise<string[]> =>
  page.locator('.livret').evaluate((livret) => {
    const lire = (racine: ParentNode): string[] =>
      [...racine.querySelectorAll('*')].flatMap((element) => [
        getComputedStyle(element).fontSize,
        ...(element.shadowRoot === null ? [] : lire(element.shadowRoot)),
      ]);
    return lire(livret);
  });

const papier = async (page: Page, cours: string, vue: Vue) => {
  await imprimerEnFenetreLarge(page, cours, vue);
  return {
    miseEnPage: await miseEnPageStable(page),
    titres: await page
      .locator('.livret__titre')
      .evaluateAll((titres) => [
        ...new Set(titres.map((titre) => getComputedStyle(titre).fontSize)),
      ]),
    tailles: await taillesDesTextes(page),
  };
};

test.describe('REM-3 · le livret papier ignore la taille du navigateur', () => {
  for (const { vue, titres } of [
    { vue: 'sujet', titres: ['20px'] },
    { vue: 'corrige', titres: [] },
  ] as const) {
    test(`REM-3 · ${COURS[0]}, ${vue} : même papier à 16 et à 20 px`, async ({ enTexteDe }) => {
      const [normal, agrandi] = await Promise.all(
        ([16, 20] as const).map((taille) =>
          enTexteDe(taille, (page) => papier(page, COURS[0], vue)),
        ),
      );

      expect(normal.titres).toEqual(titres);
      expect(normal.miseEnPage.hauteurs.length).toBeGreaterThan(0);
      expect(agrandi).toEqual(normal);
    });
  }
});
