import { expect, test, type Page } from '@playwright/test';
import { attendreAngular, erreursDe, sansContenu } from '../vitrine/ouvrir';
import { deciderDeChanger, NIVEAUX_JOUES, pariNumero, poserTousLesParis } from './jouer-les-paris';

const CHANGER = 'Je change ma façon de faire';

const debordement = (page: Page): Promise<{ page: number; rognes: string[] }> =>
  page.evaluate(() => ({
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    rognes: [...document.querySelectorAll<HTMLElement>('article.formation *')]
      .filter((element) => element.scrollWidth > element.clientWidth + 1)
      .filter((element) => getComputedStyle(element).overflowX !== 'visible')
      .map((element) => element.className || element.tagName),
  }));

const ouvrirLeNiveau = async (page: Page, slug: string): Promise<void> => {
  await sansContenu(page);
  await page.goto(`/formations/${slug}`);
  await attendreAngular(page);
};

test.describe('ECR-1 · les trois niveaux se jouent du premier pari au bilan', () => {
  for (const largeur of [375, 1280]) {
    for (const [slug, total] of Object.entries(NIVEAUX_JOUES)) {
      test(`${slug} à ${largeur} px → tous les paris posés, rien ne déborde`, async ({ page }) => {
        const erreurs = erreursDe(page);
        await page.setViewportSize({ width: largeur, height: 812 });
        await ouvrirLeNiveau(page, slug);

        await expect(page.locator('.pari')).toHaveCount(total);
        expect(await debordement(page)).toEqual({ page: 0, rognes: [] });

        expect(await poserTousLesParis(page)).toBe(total);
        await deciderDeChanger(page, 0, CHANGER);

        await expect(page.locator('.paris__bilan')).toContainText(
          `${total} paris posés sur ${total}`,
        );
        await expect(page.locator('.paris__bilan')).toContainText('Vous changez 1 pratique');
        expect(await debordement(page)).toEqual({ page: 0, rognes: [] });
        expect(erreurs).toEqual([]);
      });
    }
  }

  test('un pari posé au clavier → le focus arrive sur le titre du résultat', async ({ page }) => {
    await ouvrirLeNiveau(page, 'prompt-grand-public');
    const pari = pariNumero(page, 0);
    await expect(pari).toBeVisible();

    await pari.getByRole('radio').first().focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(pari.locator('.pari__issue')).toBeFocused();
    await expect(pari.locator('.pari__issue')).toHaveText('Pari démenti');
  });

  test('page rechargée après deux paris → rien de posé ni de coché', async ({ page }) => {
    await ouvrirLeNiveau(page, 'prompt-grand-public');
    await expect(page.locator('.pari')).toHaveCount(6);
    await poserTousLesParis(page);

    await page.reload();
    await attendreAngular(page);

    await expect(page.locator('.paris__bilan')).toHaveText('0 pari posé sur 6');
    await expect(page.locator('.pari input:checked')).toHaveCount(0);
  });
});
