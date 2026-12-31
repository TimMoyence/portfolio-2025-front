import { expect, test } from '@playwright/test';
import { ORDINATEUR, ouvrirALaTaille, sansContenu, TELEPHONE } from '../../vitrine/ouvrir';
import { envoyer, remplir } from '../formulaire-de-contact';

test.describe('QA-2 · le message d’erreur du contact suit la saisie', () => {
  test('QA-2 · une fois tout corrigé, il disparaît', async ({ page }) => {
    await sansContenu(page);
    await ouvrirALaTaille(page, '/contact', ORDINATEUR);
    await envoyer(page);
    const message = page.getByText('Merci de vérifier les champs en rouge.');
    await expect(message).toBeVisible();
    await page.locator('#firstName').fill('Camille');
    await expect(message).toBeVisible();
    await remplir(page);

    await expect(message).toHaveCount(0);
  });

  test('QA-2 · une fois parti, il ne revient qu’à un nouvel envoi', async ({ page }) => {
    await sansContenu(page);
    await ouvrirALaTaille(page, '/contact', TELEPHONE);
    const message = page.getByText('Merci de vérifier les champs en rouge.');
    await envoyer(page);
    await remplir(page);
    await expect(message).toHaveCount(0);
    await page.locator('#firstName').fill('');
    await expect(page.locator('#firstName')).toHaveAttribute('aria-invalid', 'true');
    await expect(message).toHaveCount(0);
    await envoyer(page);

    await expect(message).toBeVisible();
  });
});
