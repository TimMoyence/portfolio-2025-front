import { expect, test, type Page } from '@playwright/test';
import { installerLePupitre, SESSION } from '../../palette/pupitre';
import { ouvrir, sansContenu, TELEPHONE } from '../../vitrine/ouvrir';
import { contoursSur, exigerDesContoursVisibles } from '../contour-au-clavier';

const exigerUnMenuLisible = async (page: Page, etat: string): Promise<void> => {
  const menu = page.locator(`nav.asili-nav.${etat}`);
  await expect(menu.getByRole('link', { name: 'Contact' })).toBeVisible();
  const contours = await contoursSur(menu.locator('a:visible, button:visible'), 'nav');

  expect(contours.length).toBeGreaterThan(5);
  exigerDesContoursVisibles(contours);
};

test.describe('LEC-1 · au clavier, l’élément visé se voit dans le menu', () => {
  test('LEC-1 · posé sur le papier d’une page de nuit', async ({ page }) => {
    await sansContenu(page);
    await ouvrir(page, '/formations');
    await page.keyboard.press('Tab');
    await page
      .locator('.papier')
      .first()
      .evaluate((papier) => {
        scrollTo({ top: papier.getBoundingClientRect().top + 200, behavior: 'instant' });
      });
    await expect(page.locator('nav.asili-nav')).toHaveClass(/sur-papier/);

    await exigerUnMenuLisible(page, 'sur-papier');
  });

  test('LEC-1 · ouvert au téléphone sur la synthèse d’une séance', async ({ page }) => {
    await page.setViewportSize(TELEPHONE);
    await installerLePupitre(page);
    await page.goto(`/cours/seance/${SESSION}/synthese`);
    await expect(page.locator('main h1, main h2').first()).toBeVisible();
    await page.locator('.asili-burger').focus();
    await page.keyboard.press('Enter');

    await exigerUnMenuLisible(page, 'ouvert');
  });
});
