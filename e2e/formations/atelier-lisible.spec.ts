import { expect, test } from '@playwright/test';
import { sansContenu } from '../vitrine/ouvrir';

const opacite = (bouton: Element): string => getComputedStyle(bouton).opacity;

test.describe('FOR-6 · l’atelier dit clairement ce qu’il attend', () => {
  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
    await page.goto('/formations/automatiser-avec-ia#etape-2');
  });

  test('le bouton paraît éteint tant que la réponse est trop courte, puis s’allume', async ({
    page,
  }) => {
    const bouton = page.getByRole('button', { name: 'Faire corriger ma réponse' });

    await expect(bouton).toBeDisabled();
    expect(await bouton.evaluate(opacite)).toBe('0.45');

    await page.locator('#atelier-reponse').fill('une réponse assez longue '.repeat(3));
    await expect(bouton).toBeEnabled();
    expect(await bouton.evaluate(opacite)).toBe('1');
  });

  test('une espace sépare la mention du lien vers la politique', async ({ page }) => {
    expect(await page.locator('#atelier-mention').innerText()).toContain(
      '«\u00a0Tout effacer\u00a0». Politique de confidentialité',
    );
  });
});
