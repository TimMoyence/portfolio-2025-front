import { expect, test, type Page } from '@playwright/test';
import { attendreAngular, sansContenu } from '../../vitrine/ouvrir';

const EXPLICATION =
  'Écrivez une règle que vous pourriez appliquer vous-même, sans demander à l’IA ce qu’elle a compris.';

const exercice = (page: Page) => page.getByTestId('exercice');

test.describe('ACC-2 · l’exercice de l’accueil répond au premier choix', () => {
  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
    await page.goto('/');
    await attendreAngular(page);
  });

  test('ACC-2 · avant tout choix, trois boutons et aucune réponse, même sans la scène', async ({
    page,
  }) => {
    await expect(page.locator('app-lieu[data-scene="plate"]')).toBeAttached();
    await expect(exercice(page).getByRole('button')).toHaveText([
      'La première',
      'La seconde',
      'Autant l’une que l’autre',
    ]);
    await expect(exercice(page)).not.toContainText(EXPLICATION);
  });

  for (const [choix, verdict] of [
    ['La seconde', 'Oui, la seconde.'],
    ['La première', 'La seconde.'],
    ['Autant l’une que l’autre', 'La seconde.'],
  ] as const) {
    test(`ACC-2 · « ${choix} » reçoit la réponse et la formation`, async ({ page }) => {
      await expect(exercice(page)).toBeAttached();
      await exercice(page).getByRole('button', { name: choix, exact: true }).click();

      const reponse = exercice(page).getByRole('status');
      await expect(reponse.locator('strong')).toHaveText(verdict);
      await expect(reponse).toContainText(EXPLICATION);
      await expect(
        reponse.getByRole('link', { name: 'Automatiser une tâche sans perdre la main' }),
      ).toHaveAttribute('href', /\/formations\/automatiser-avec-ia$/);
      await expect(exercice(page).getByRole('button')).toHaveCount(0);
    });
  }
});
