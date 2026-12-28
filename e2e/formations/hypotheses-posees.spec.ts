import { expect, test, type Page } from '@playwright/test';
import { attendreAngular, erreursDe, ouvrirLaFormation } from '../vitrine/ouvrir';
import { ouvrirLEtape, surChaqueEtape } from './etapes/ouvrir-l-etape';
import {
  deciderDeChanger,
  NIVEAUX_JOUES,
  hypotheseNumero,
  ouvrirLHypothese,
  poserToutesLesHypotheses,
} from './repondre-aux-hypotheses';

const CHANGER = 'Je change ma façon de faire';

const debordement = (page: Page): Promise<{ page: number; rognes: string[] }> =>
  page.evaluate(() => ({
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    rognes: [...document.querySelectorAll<HTMLElement>('article.formation *')]
      .filter((element) => element.scrollWidth > element.clientWidth + 1)
      .filter((element) => getComputedStyle(element).overflowX !== 'visible')
      .map((element) => element.className || element.tagName),
  }));

test.describe('ECR-1 · les trois niveaux se jouent de la première hypothèse au bilan', () => {
  for (const largeur of [375, 1280]) {
    for (const [slug, total] of Object.entries(NIVEAUX_JOUES)) {
      test(`${slug} à ${largeur} px → toutes les hypothèses posées, rien ne déborde`, async ({
        page,
      }) => {
        const erreurs = erreursDe(page);
        await page.setViewportSize({ width: largeur, height: 812 });
        await ouvrirLaFormation(page, slug);

        const rienNeDeborde = async (): Promise<void> => {
          expect(await debordement(page)).toEqual({ page: 0, rognes: [] });
        };
        await expect(page.locator('.hypothese')).toHaveCount(total);
        await surChaqueEtape(page, rienNeDeborde);

        expect(await poserToutesLesHypotheses(page)).toBe(total);
        await deciderDeChanger(page, 0, CHANGER);

        await expect(page.locator('.hypotheses__bilan')).toContainText(
          `${total} hypothèses posées sur ${total}`,
        );
        await expect(page.locator('.hypotheses__bilan')).toContainText('Vous changez 1 pratique');
        await surChaqueEtape(page, rienNeDeborde);
        expect(erreurs).toEqual([]);
      });
    }
  }

  test('une hypothèse posée au clavier → le focus arrive sur le titre du résultat', async ({
    page,
  }) => {
    await ouvrirLaFormation(page, 'prompt-grand-public');
    await ouvrirLHypothese(page, 0);
    const hypothese = hypotheseNumero(page, 0);
    await expect(hypothese).toBeVisible();

    await hypothese.getByRole('radio').first().focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(hypothese.locator('.hypothese__issue')).toBeFocused();
    await expect(hypothese.locator('.hypothese__issue')).toHaveText('Hypothèse démentie');
  });

  for (const largeur of [375, 1280]) {
    test(`rechargée à ${largeur} px → réponses gardées, puis effacées`, async ({ page }) => {
      const erreurs = erreursDe(page);
      await page.setViewportSize({ width: largeur, height: 812 });
      await ouvrirLaFormation(page, 'prompt-grand-public');
      await poserToutesLesHypotheses(page);
      await deciderDeChanger(page, 0, CHANGER);
      const curseur = page.locator('.hypothese input[type="range"]').first();
      const pose = await curseur.inputValue();

      await page.goto(page.url().split('#')[0]);
      await page.reload();
      await attendreAngular(page);
      const reprendre = page.getByRole('link', { name: 'Reprendre à l’étape 7' });
      await expect(reprendre).toBeInViewport({ ratio: 1 });
      await reprendre.click();

      await expect(page.locator('[data-etape="7"]')).toBeVisible();
      await expect(page.locator('.hypothese__resultat')).toHaveCount(6);
      await expect(page.locator('.hypothese__demande')).toHaveCount(6);
      await expect(curseur).toHaveValue(pose);
      await ouvrirLHypothese(page, 0);
      await expect(hypotheseNumero(page, 0).getByRole('radio').first()).toBeChecked();
      await expect(page.getByRole('button', { name: CHANGER, pressed: true })).toBeVisible();

      await ouvrirLEtape(page, 9);
      await expect(page.locator('.points li')).toHaveCount(6);
      const [nom, lien] = await Promise.all(
        ['.points__nom', '.points a'].map((cible) => page.locator(cible).last().boundingBox()),
      );
      expect(lien?.y).toBeGreaterThanOrEqual((nom?.y ?? Infinity) + (nom?.height ?? 0));
      expect(await debordement(page)).toEqual({ page: 0, rognes: [] });
      await page.getByRole('button', { name: 'Tout effacer' }).click();

      await expect(page.getByRole('link', { name: 'Commencer', exact: true })).toBeVisible();
      await expect(page.locator('[data-etape="1"] h2')).toBeFocused();
      await expect(page.locator('.hypothese input:checked')).toHaveCount(0);
      await expect(page.locator('.hypothese__resultat')).toHaveCount(0);
      await expect(page.locator('.hypothese__demande')).toHaveCount(0);
      expect(await page.evaluate(() => Object.keys(localStorage).join())).not.toContain('progres');
      expect(erreurs).toEqual([]);
    });
  }
});
