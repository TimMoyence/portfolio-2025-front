import { expect, test, type Page } from '@playwright/test';
import { SLUGS_DES_REALISATIONS } from '../../../src/testing/fixtures/slugs-des-realisations';
import {
  attendreAngular,
  debordement,
  ETROIT,
  ouvrirALaTaille,
  sansContenu,
  TELEPHONE,
} from '../../vitrine/ouvrir';
import { exigerLaLectureClaire } from './lecture';

const QUATORZE_POUCES = { width: 1512, height: 860 };

const PAGES = [
  '/',
  '/projets',
  ...SLUGS_DES_REALISATIONS.map((slug) => `/projets/${slug}`),
  '/offer',
  '/presentation',
  '/contact',
  '/growth-audit',
  '/formations',
  '/formations/digitale',
  '/formations/cours',
  '/articles',
];

const CHAMPS =
  'main form :is(input, select, textarea, button):not([aria-hidden="true"], [aria-hidden="true"] *):visible';

const champsCouverts = (page: Page): Promise<readonly string[]> =>
  page.locator(CHAMPS).evaluateAll((champs) =>
    champs.flatMap((champ) => {
      champ.scrollIntoView({ block: 'center', behavior: 'instant' });
      const { left, top, width, height } = champ.getBoundingClientRect();
      const dessus = document.elementFromPoint(left + width / 2, top + height / 2);
      const libre =
        dessus !== null &&
        (champ.contains(dessus) || dessus.contains(champ) || dessus.closest('label') !== null);
      return libre ? [] : [champ.id || champ.outerHTML.slice(0, 80)];
    }),
  );

test.describe('VIT-1 · la vitrine s’ouvre sur le quai puis passe à une lecture claire', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test.beforeEach(({ page }) => sansContenu(page));

  for (const taille of [QUATORZE_POUCES, TELEPHONE, ETROIT]) {
    for (const chemin of PAGES) {
      test(`VIT-1 · ${chemin} en ${taille.width} × ${taille.height}`, async ({ page }) => {
        await ouvrirALaTaille(page, chemin, taille);

        await exigerLaLectureClaire(page);
        await expect(page.locator('h1')).toHaveCount(1);
        expect(await debordement(page)).toBeLessThanOrEqual(0);
      });
    }

    for (const chemin of ['/contact', '/growth-audit']) {
      test(`VIT-1 · rien ne couvre un champ de ${chemin} en ${taille.width} px`, async ({
        page,
      }) => {
        await ouvrirALaTaille(page, chemin, taille);
        await exigerLaLectureClaire(page);
        await page.getByTestId('bandeau-cookies-compris').click();

        expect(await champsCouverts(page)).toEqual([]);
      });
    }
  }

  test('VIT-1 · le bandeau cookies se ferme dès la première visite, en 320 px', async ({
    page,
  }) => {
    await page.setViewportSize(ETROIT);
    await page.goto('/');
    await attendreAngular(page);
    await exigerLaLectureClaire(page);
    await page.getByTestId('bandeau-cookies-compris').click();

    await expect(page.locator('.cookie-banner')).toHaveCount(0);
  });
});
