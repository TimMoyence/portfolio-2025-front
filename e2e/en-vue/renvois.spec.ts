import { expect, test, type Locator, type Page } from '@playwright/test';
import { DANS_L_ECRAN } from './bornes';
import { surChaqueEcran } from './dans-l-ecran';
import { envoiDAcces, envoiDuContact, ouvrir, placeApresEnvoi } from './formulaire';

const MOT_DE_PASSE = 'Mot-de-passe-1-Solide!';
const AUTRE_MOT_DE_PASSE = 'Autre-mot-de-passe-2-Solide!';

async function deuxEnvois(page: Page, bouton: Locator, message: Locator): Promise<string> {
  await placeApresEnvoi(page, bouton, message);
  return placeApresEnvoi(page, bouton, message);
}

test.describe('VUE-4 · le message revient dans l’écran à chaque envoi', () => {
  surChaqueEcran(() => {
    test('contact envoyé vide deux fois → « vérifiez les champs » dans l’écran au second envoi', async ({
      page,
    }) => {
      await ouvrir(page, '/contact', '/contacts');

      expect(await deuxEnvois(page, ...envoiDuContact(page))).toBe(DANS_L_ECRAN);
    });

    test('mot de passe oublié en panne → le message d’erreur dans l’écran', async ({ page }) => {
      await ouvrir(page, '/forgot-password', '/auth/forgot-password');
      await page.locator('#email').fill('lecteur@exemple.fr');

      expect(await placeApresEnvoi(page, ...envoiDAcces(page))).toBe(DANS_L_ECRAN);
    });

    test('réinitialisation aux mots de passe différents, deux fois → le refus dans l’écran', async ({
      page,
    }) => {
      await ouvrir(page, '/reset-password?token=jeton-d-essai', '/auth/reset-password');
      const [premier, second] = await page.locator('form input[type="password"]').all();
      await premier.fill(MOT_DE_PASSE);
      await second.fill(AUTRE_MOT_DE_PASSE);

      expect(await deuxEnvois(page, ...envoiDAcces(page))).toBe(DANS_L_ECRAN);
    });

    test('newsletter du pied de page en panne → le message d’erreur dans l’écran', async ({
      page,
    }) => {
      await ouvrir(page, '/contact', '/newsletter/subscribe');
      const formulaire = page.locator('app-footer app-newsletter-form');
      await formulaire.locator('input[type="email"]').fill('lecteur@exemple.fr');
      await formulaire.locator('[data-newsletter-consentement]').check();

      expect(
        await placeApresEnvoi(
          page,
          formulaire.locator('button[type="submit"]'),
          formulaire.locator('[data-newsletter-erreur]'),
        ),
      ).toBe(DANS_L_ECRAN);
    });
  });
});
