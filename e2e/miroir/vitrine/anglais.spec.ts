import { expect, test, type Page } from '@playwright/test';
import { baseAnglaise, exigerLaPorteSsr } from '../../porte-ssr';
import { attendreAngular, ORDINATEUR, sansContenu } from '../../vitrine/ouvrir';
import { attendreLaScene, observerLaScene } from '../lieu/scene';
import { exigerLaLectureClaire, lisible, textesDe } from './lecture';

const VITRINE = [
  '',
  '/projets',
  '/projets/atlanticbike',
  '/offer',
  '/presentation',
  '/contact',
  '/growth-audit',
];

const MOTS_FRANCAIS = /\b(votre|vous|avec|projet|besoin|métier|écrire|sont|une)\b/i;

const ouvrirEnAnglais = async (page: Page, chemin: string): Promise<void> => {
  await page.goto(`${baseAnglaise}/en${chemin}`);
  await attendreAngular(page);
};

test.describe('VIT-2 · chaque page se lit en anglais', () => {
  test.beforeEach(({ page }) => sansContenu(page));
  exigerLaPorteSsr({ anglaise: true });
  test.use({ viewport: ORDINATEUR });

  test('VIT-2 · le menu anglais', async ({ page }) => {
    await ouvrirEnAnglais(page, '');

    expect(await textesDe(page.locator('.asili-nav__pages a'))).toEqual([
      'Work',
      'Build a website',
      'Learn',
      'Journal',
      'Tim',
      'Contact',
    ]);
  });

  test('VIT-2 · le prix anglais de l’offre', async ({ page }) => {
    await ouvrirEnAnglais(page, '/offer');

    expect(lisible(await page.locator('main').innerText())).toContain('from €1,500 excl. VAT');
  });

  for (const chemin of VITRINE) {
    test(`VIT-2 · /en${chemin} ne parle qu’anglais et reste en anglais`, async ({ page }) => {
      await ouvrirEnAnglais(page, chemin);
      await exigerLaLectureClaire(page);

      const phrases = await page
        .locator('main')
        .evaluate((main) =>
          [...main.querySelectorAll('h1, h2, h3, p, li, dt, dd, summary, label, a, button')].map(
            (element) => element.textContent ?? '',
          ),
        );
      expect(phrases.map(lisible).filter((phrase) => MOTS_FRANCAIS.test(phrase))).toEqual([]);
      expect(
        await page
          .locator('a[href^="/fr"]')
          .evaluateAll((liens) =>
            liens
              .filter((lien) => lien.getAttribute('hreflang') !== 'fr')
              .map((lien) => lien.outerHTML),
          ),
      ).toEqual([]);
    });
  }

  test('VIT-2 · les textes dessinés dans la scène sont anglais', async ({ page }) => {
    await observerLaScene(page);
    await page.addInitScript(() => {
      const ecrits: string[] = [];
      Object.assign(window, { textesDessines: ecrits });
      const ecrire = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (
        this: CanvasRenderingContext2D,
        ...parametres: Parameters<typeof ecrire>
      ) {
        ecrits.push(parametres[0]);
        ecrire.apply(this, parametres);
      };
    });
    await ouvrirEnAnglais(page, '');
    await attendreLaScene(page);
    const ecrits = await page.evaluate(
      () => (window as unknown as { textesDessines: string[] }).textesDessines,
    );

    expect(ecrits.length).toBeGreaterThan(3);
    expect(
      ecrits.filter((texte) => MOTS_FRANCAIS.test(texte) || /reflet|factures/i.test(texte)),
    ).toEqual([]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'The true reflection of your craft.',
    );
  });
});
