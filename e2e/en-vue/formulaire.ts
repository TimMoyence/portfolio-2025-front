import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { zAuthResponseDto } from '../../contrat/zod.gen';
import {
  intercepterApi,
  MOCK_SESSION,
  servirJson,
  servirRefus,
  servirSansContenu,
} from '../fixtures';
import { attendreAngular } from '../vitrine/ouvrir';
import { placeDe } from './bornes';
import { attendreLaFinDuDefilement, poserAuBasDeLEcran } from './dans-l-ecran';

const PANNE = { message: 'Panne du serveur', statusCode: 500 };

const refuser =
  (fin: string) =>
  (route: Route, chemin: string): Promise<void> => {
    if (chemin.endsWith('/auth/refresh') && fin === '/auth/profile') {
      return servirJson(route, zAuthResponseDto, MOCK_SESSION);
    }
    return chemin.endsWith(fin) ? servirRefus(route, 500, PANNE) : servirSansContenu(route);
  };

export async function ouvrir(page: Page, chemin: string, fin: string): Promise<void> {
  await intercepterApi(page, refuser(fin));
  await page.goto(chemin);
  await attendreAngular(page);
  await expect(page.locator('.cookie-banner')).toBeVisible();
}

type Envoi = readonly [bouton: Locator, message: Locator];

export const envoiDuContact = (page: Page): Envoi => [
  page.getByRole('button', { name: 'Envoyer', exact: true }),
  page.getByRole('alert').filter({ hasText: 'Merci de vérifier les champs en rouge.' }),
];

export const envoiDAcces = (page: Page): Envoi => [
  page.locator('.auth-submit'),
  page.locator('app-auth-erreur .auth-msg'),
];

export const MESSAGE_DE_CONNEXION = '#auth-tab-log-in .auth-msg[role="alert"]';

export async function remplirLaConnexion(page: Page): Promise<Locator> {
  await page.locator('#auth-trigger-log-in').click();
  await page.locator('#auth-tab-log-in #login-email').fill('lecteur@exemple.fr');
  await page.locator('#auth-tab-log-in #login-password').fill('mot-de-passe-d-essai');
  return page.locator('#auth-tab-log-in button[type="submit"]');
}

export async function placeApresEnvoi(
  page: Page,
  bouton: Locator,
  message: Locator,
): Promise<string> {
  await poserAuBasDeLEcran(page, bouton);
  await bouton.click();
  await expect(message).not.toBeEmpty();
  await attendreLaFinDuDefilement(page);
  return placeDe(message);
}
