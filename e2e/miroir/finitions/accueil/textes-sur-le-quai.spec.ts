import { expect, test, type Page } from '@playwright/test';
import { rapportDeContraste } from '../../../../src/testing/rendu/contraste';
import { ORDINATEUR, TELEPHONE } from '../../../vitrine/ouvrir';
import { pixels, textesTropPales } from '../reseau/fond';
import { allerAuChapitre, avancer, ouvrirEnTenantLeTemps } from './horloge';

const PORTABLE = { width: 1024, height: 768 };
const PAGES = [
  '/projets',
  '/formations',
  '/articles',
  '/presentation',
  '/contact',
  '/growth-audit',
  '/projets/atlanticbike',
  '/projets/maria-naumenko',
  '/projets/musaium',
  '/projets/gestion-de-chais',
  '/projets/outillage-claude',
];

const menuTropPale = async (page: Page): Promise<readonly string[]> => {
  const liens = page
    .locator('.asili-nav')
    .locator('.asili-logo__name, .asili-nav__link, .asili-burger');
  const zones = await liens.evaluateAll((elements) =>
    elements
      .filter((element) => element.checkVisibility({ visibilityProperty: true }))
      .map((element) => element.getBoundingClientRect())
      .filter(({ width }) => width > 0)
      .map(({ x, y, width, height }) => ({
        x,
        y: y + height * 0.25,
        largeur: width,
        hauteur: height * 0.5,
      })),
  );
  const encre = await page.addStyleTag({
    content: '.asili-nav * { color: transparent !important; text-decoration: none !important; }',
  });
  const fonds = await pixels(page, zones);
  await encre.evaluate((style) => (style as HTMLStyleElement).remove());
  return fonds.filter((fond) => rapportDeContraste('rgb(255, 255, 255)', fond) < 4.5);
};

const illisibles = async (page: Page): Promise<readonly string[]> => [
  ...(await textesTropPales(page)),
  ...(await menuTropPale(page)),
];

for (const taille of [ORDINATEUR, PORTABLE, TELEPHONE]) {
  for (const chemin of PAGES) {
    test(`QA-9 · ${chemin} à ${taille.width} px, le titre et le menu se lisent sur le quai`, async ({
      page,
    }) => {
      await ouvrirEnTenantLeTemps(page, taille, chemin);
      await avancer(page, 16, 250);

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await illisibles(page)).toEqual([]);
    });
  }

  test(`QA-9 · à ${taille.width} px, chaque chapitre de l’accueil se lit, menu compris`, async ({
    page,
  }) => {
    test.slow();
    await ouvrirEnTenantLeTemps(page, taille, '/');
    const chapitres = page.locator('.projet, .nom');
    await expect(chapitres).toHaveCount(5);
    for (const chapitre of await chapitres.all()) {
      await allerAuChapitre(page, chapitre);

      expect(await illisibles(page)).toEqual([]);
    }
  });
}
