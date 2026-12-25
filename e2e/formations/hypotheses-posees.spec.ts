import { expect, test, type Page } from '@playwright/test';
import { attendreAngular, erreursDe, ouvrirLaFormation } from '../vitrine/ouvrir';
import { surChaqueEtape } from './etapes/ouvrir-l-etape';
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

  test('page rechargée après deux hypothèses → rien de posé ni de coché', async ({ page }) => {
    await ouvrirLaFormation(page, 'prompt-grand-public');
    await expect(page.locator('.hypothese')).toHaveCount(6);
    await poserToutesLesHypotheses(page);

    await page.reload();
    await attendreAngular(page);

    await expect(page.locator('.hypotheses__bilan')).toHaveText('0 hypothèse posée sur 6');
    await expect(page.locator('.hypothese input:checked')).toHaveCount(0);
  });
});
