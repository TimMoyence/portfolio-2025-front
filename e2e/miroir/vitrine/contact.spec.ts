import { expect, test, type Page } from '@playwright/test';
import { zContactResponseDto } from '../../../contrat/zod.gen';
import { intercepterApi, servirJson, servirRefus, servirSansContenu } from '../../fixtures';
import { envoyer, remplir } from '../formulaire-de-contact';
import { enLecture, ouvrirSurSonFormulaire } from './lecture';

const ouvrirLeContact = async (
  page: Page,
  chemin = '/contact',
  statut = 201,
): Promise<readonly unknown[]> => {
  const envois: unknown[] = [];
  await intercepterApi(page, async (route, adresse) => {
    if (!adresse.endsWith('/contacts')) {
      await servirSansContenu(route);
      return;
    }
    envois.push(route.request().postDataJSON());
    if (statut >= 400) await servirRefus(route, statut, { message: 'indisponible' });
    else await servirJson(route, zContactResponseDto, { message: 'ok', httpCode: 201 }, statut);
  });
  await ouvrirSurSonFormulaire(page, chemin, '#besoin');
  return envois;
};

test.describe('CON-1 · le contact garde ses champs, ses refus et sa confirmation', () => {
  test('CON-1 · un formulaire complet part une fois et se confirme', async ({ page }) => {
    const envois = await ouvrirLeContact(page);
    await remplir(page);
    await envoyer(page);

    await expect(page.getByText('Message envoyé. Je reviens vers vous rapidement.')).toBeVisible();
    expect(envois).toHaveLength(1);
    expect(envois[0]).toMatchObject({
      firstName: 'Camille',
      lastName: 'Durand',
      email: 'camille@exemple.fr',
      subject: 'Créer un site',
      terms: true,
    });
  });

  test('CON-1 · un formulaire vide montre son premier manque, sans envoi', async ({ page }) => {
    const envois = await ouvrirLeContact(page);
    await envoyer(page);

    await expect(page.getByText('Merci de vérifier les champs en rouge.')).toBeVisible();
    await expect(page.locator('#besoin')).toBeFocused();
    expect(envois).toEqual([]);
  });

  test('CON-1 · ?besoin=creer choisit « Créer un site »', async ({ page }) => {
    await ouvrirLeContact(page, '/contact?besoin=creer');

    await expect(page.locator('#besoin option:checked')).toHaveText('Créer un site');
  });

  test('CON-1 · une demande d’accès arrive préremplie', async ({ page }) => {
    await ouvrirLeContact(page, '/contact?reason=access&app=teacher');

    await expect(page.locator('#besoin option:checked')).toHaveText('Demande d’accès application');
    await expect(page.locator('#message')).toHaveValue(/je souhaite un accès à l’espace formateur/);
  });

  test('CON-1 · quatre questions fréquentes', async ({ page }) => {
    await ouvrirLeContact(page);

    await expect(enLecture(page).locator('app-asili-faq details')).toHaveCount(4);
  });

  test('CON-1 · serveur en panne : la saisie reste', async ({ page }) => {
    await ouvrirLeContact(page, '/contact', 503);
    await remplir(page);
    await envoyer(page);

    await expect(page.locator('main form [role="alert"]').first()).toBeVisible();
    await expect(page.locator('#firstName')).toHaveValue('Camille');
    await expect(page.locator('#message')).toHaveValue('Un site pour mon atelier de reliure.');
  });

  test('CON-1 · un double clic n’envoie qu’une fois', async ({ page }) => {
    const envois = await ouvrirLeContact(page);
    await remplir(page);
    await page.locator('main form button[type="submit"]').dblclick();

    await expect(page.getByText('Message envoyé.')).toBeVisible();
    expect(envois).toHaveLength(1);
  });

  test('CON-1 · sans accord sur les conditions, rien ne part', async ({ page }) => {
    const envois = await ouvrirLeContact(page);
    await remplir(page);
    await page.locator('main form input[name="terms"]').uncheck();
    await envoyer(page);

    await expect(page.getByText('Merci de vérifier les champs en rouge.')).toBeVisible();
    expect(envois).toEqual([]);
  });
});
