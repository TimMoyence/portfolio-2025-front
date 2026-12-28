import { expect, test } from '@playwright/test';
import { DANS_L_ECRAN, ECRANS } from './bornes';
import { attendreLaFinDuDefilement, poserAuBasDeLEcran, surChaqueEcran } from './dans-l-ecran';
import {
  envoiDuContact,
  MESSAGE_DE_CONNEXION,
  ouvrir,
  placeApresEnvoi,
  remplirLaConnexion,
} from './formulaire';

test.describe('VUE-3 · le message d’un formulaire vient dans l’écran', () => {
  surChaqueEcran(() => {
    test('contact envoyé vide → « vérifiez les champs » dans l’écran', async ({ page }) => {
      await ouvrir(page, '/contact', '/contacts');

      expect(await placeApresEnvoi(page, ...envoiDuContact(page))).toBe(DANS_L_ECRAN);
    });

    test('connexion en panne → le message d’erreur dans l’écran', async ({ page }) => {
      await ouvrir(page, '/login', '/auth/login');
      expect(
        await placeApresEnvoi(
          page,
          await remplirLaConnexion(page),
          page.locator(MESSAGE_DE_CONNEXION),
        ),
      ).toBe(DANS_L_ECRAN);
    });

    test('diagnostic en panne → le message d’erreur dans l’écran', async ({ page }) => {
      await ouvrir(page, '/growth-audit', '/audits');
      await page.locator('input[name="websiteName"]').fill('exemple.fr');
      await page.locator('#contactValue').fill('lecteur@exemple.fr');
      await page.locator('input[name="rgpdConsent"]').check();

      expect(
        await placeApresEnvoi(
          page,
          page.getByRole('button', { name: /Demander mon diagnostic/ }),
          page.locator('p.text-scheme-danger[role="alert"]'),
        ),
      ).toBe(DANS_L_ECRAN);
    });

    test('profil en panne → le message d’erreur dans l’écran', async ({ page }) => {
      await ouvrir(page, '/profil', '/auth/profile');
      await page.getByRole('button', { name: 'Modifier' }).first().click();

      expect(
        await placeApresEnvoi(
          page,
          page.getByRole('button', { name: 'Enregistrer' }),
          page.locator('.pf-msg.err'),
        ),
      ).toBe(DANS_L_ECRAN);
    });
  });

  for (const { chemin, fin, champ, bouton } of [
    {
      chemin: '/growth-audit',
      fin: '/audits',
      champ: '#contactValue',
      bouton: 'Demander mon diagnostic',
    },
    { chemin: '/contact', fin: '/contacts', champ: '#email', bouton: 'Envoyer' },
    {
      chemin: '/forgot-password',
      fin: '/auth/forgot-password',
      champ: 'main input[type="email"]',
      bouton: /lien/i,
    },
  ]) {
    test(`${chemin}, e-mail faux puis clic → le clic compte, même quand l’erreur pousse le bouton`, async ({
      page,
    }) => {
      await ouvrir(page, chemin, fin);
      await page.locator(champ).fill('visiteur');
      const envoi = page
        .locator('main form')
        .getByRole('button', { name: bouton, exact: typeof bouton === 'string' });
      const envois = await page.evaluateHandle(() => {
        const compte = { total: 0 };
        document.addEventListener('submit', () => (compte.total += 1), true);
        return compte;
      });
      await poserAuBasDeLEcran(page, envoi);
      await page.locator(champ).focus();
      const { x, y, width } = (await envoi.boundingBox())!;
      await page.mouse.move(x + width / 2, y + 3);
      await page.mouse.down();
      await page.evaluate(
        () => new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite))),
      );
      await page.mouse.up();

      expect(await envois.evaluate(({ total }) => total)).toBe(1);
    });
  }

  test.describe('sans défilement inutile', () => {
    test.use({ viewport: ECRANS[1].viewport });

    test('14 pouces, connexion en panne, message déjà visible → la page ne bouge pas', async ({
      page,
    }) => {
      await ouvrir(page, '/login', '/auth/login');
      const bouton = await remplirLaConnexion(page);
      await poserAuBasDeLEcran(page, bouton);
      const avant = await page.evaluate(() => scrollY);

      await bouton.click();
      await expect(page.locator(MESSAGE_DE_CONNEXION)).not.toBeEmpty();
      await attendreLaFinDuDefilement(page);

      expect(await page.evaluate(() => scrollY)).toBe(avant);
    });

    for (const [chemin, fin] of [
      ['/contact', '/contacts'],
      ['/login', '/auth/login'],
      ['/growth-audit', '/audits'],
      ['/profil', '/auth/profile'],
      ['/formations/automatiser-avec-ia', '/corrections'],
    ] as const) {
      test(`${chemin} ouvert sans envoi → la page reste en haut`, async ({ page }) => {
        await ouvrir(page, chemin, fin);
        await attendreLaFinDuDefilement(page);

        expect(await page.evaluate(() => scrollY)).toBe(0);
      });
    }
  });
});
