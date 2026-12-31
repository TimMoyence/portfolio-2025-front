import { expect, test, type Locator, type Page } from '@playwright/test';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { ouvrirALaTaille, sansAnimationNiContenu } from '../../ouvrir';

const FAMILLES = ['Sites web', 'Apps mobiles', 'Sur-mesure', 'Outils'];

const ouvrirEn = (page: Page, width: number, height: number, chemin = '/projets') =>
  ouvrirALaTaille(page, chemin, { width, height });

const sommaire = (page: Page): Locator =>
  page.getByRole('navigation', { name: 'Familles de réalisations' });

const margeSousLeMenu = async (page: Page, nom: string): Promise<number> => {
  const titre = page.getByRole('heading', { level: 2, name: nom, exact: true });
  await expect(titre).toBeInViewport({ ratio: 1 });
  const menu = (await page.locator('nav.asili-nav').boundingBox())!;
  return (await titre.boundingBox())!.y - menu.y - menu.height;
};

sansAnimationNiContenu();

test.describe('REA-3 · un sommaire dès l ouverture', () => {
  for (const [width, height] of [
    [390, 664],
    [1440, 813],
  ]) {
    test(`REA-3 · ${width} × ${height} : quatre familles au premier écran`, async ({ page }) => {
      await ouvrirEn(page, width, height);

      await expect(sommaire(page).getByRole('link')).toHaveText(FAMILLES);
      const bandeau = (await page.locator('.cookie-banner').boundingBox())!;
      const cadre = (await sommaire(page).boundingBox())!;
      expect(cadre.y + cadre.height).toBeLessThanOrEqual(bandeau.y);
    });

    test(`REA-3 · ${width} px : « Outils » amène son titre sous le menu`, async ({ page }) => {
      await ouvrirEn(page, width, height);
      await sommaire(page).getByRole('link', { name: 'Outils' }).click();
      await expect(page).toHaveURL(/\/projets#famille-outils$/);

      expect(await margeSousLeMenu(page, 'Outils')).toBeGreaterThanOrEqual(0);
    });
  }

  for (const [nom, premier] of [
    ['Sites web', '/projets/atlanticbike'],
    ['Outils', '/projets/schema-atlas'],
  ]) {
    test(`REA-3 · au clavier, « ${nom} » mène à sa famille : Tab atteint ${premier}`, async ({
      page,
    }) => {
      await ouvrirEn(page, 1440, 813);
      await sommaire(page).getByRole('link', { name: nom }).focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#famille-/);
      expect(await margeSousLeMenu(page, nom)).toBeGreaterThanOrEqual(0);
      await page.keyboard.press('Tab');

      await expect(page.locator(`app-liste-de-projets a[href="${premier}"]`)).toBeFocused();
    });
  }

  test('REA-3 · en anglais', async ({ page }) => {
    exigerLaPorteSsr({ anglaise: true });
    await ouvrirEn(page, 1440, 813, `${baseAnglaise}/en/projets`);

    await expect(
      page.getByRole('navigation', { name: 'Project families' }).getByRole('link').first(),
    ).toHaveText('Websites');
  });
});

test.describe('REA-5 · au téléphone, le contenu suit le titre', () => {
  for (const chemin of ['/projets', '/offer', '/presentation']) {
    test(`REA-5 · ${chemin} à 390 × 844 : la suite commence avant 1,1 écran`, async ({ page }) => {
      await ouvrirEn(page, 390, 844, chemin);
      const haut = await page
        .locator('.papier')
        .first()
        .evaluate((papier) => papier.getBoundingClientRect().top + scrollY);

      expect(haut).toBeLessThan(844 * 1.1);
    });
  }
});
