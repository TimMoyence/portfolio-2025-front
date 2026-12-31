import { expect, test, type Page } from '@playwright/test';
import { zContactResponseDto } from '../../../contrat/zod.gen';
import { intercepterApi, servirJson, servirSansContenu } from '../../fixtures';
import { attendreAngular } from '../../vitrine/ouvrir';
import { envoyer, remplir } from '../formulaire-de-contact';

const ecrireSonNom = async (page: Page, nom: string): Promise<void> => {
  const champ = page.getByLabel('Écrivez votre nom sur l’eau.');
  await expect(champ).toHaveCount(1);
  await champ.fill(nom);
  await page
    .locator('[data-chapitre="nom"]')
    .getByRole('link', { name: 'Parler de mon projet' })
    .click();
  await expect(page).toHaveURL(/\/contact\?besoin=creer$/);
};

test.describe('ACC-3 · le nom écrit sur l’eau remplit le contact', () => {
  test.beforeEach(async ({ page }) => {
    await intercepterApi(page, async (route, chemin) => {
      if (chemin.endsWith('/contacts')) {
        await servirJson(route, zContactResponseDto, { message: 'ok', httpCode: 201 }, 201);
        return;
      }
      await servirSansContenu(route);
    });
    await page.goto('/');
    await attendreAngular(page);
  });

  for (const [ecrit, prenom, nom] of [
    ['Camille Durand', 'Camille', 'Durand'],
    ['Camille', 'Camille', ''],
    ['Marie-Charlotte de la Tour', 'Marie-Charlotte', 'de la Tour'],
    ['  Camille   Durand ', 'Camille', 'Durand'],
    ['   ', '', ''],
  ] as const) {
    test(`ACC-3 · « ${ecrit} » donne « ${prenom} » et « ${nom} »`, async ({ page }) => {
      await ecrireSonNom(page, ecrit);

      await expect(page.locator('#firstName')).toHaveValue(prenom);
      await expect(page.locator('#lastName')).toHaveValue(nom);
      await expect(page.locator('#besoin')).toHaveValue('creer');
    });
  }

  test('ACC-3 · le nom ne passe ni par l’adresse, ni par l’historique, ni par le stockage', async ({
    page,
  }) => {
    await ecrireSonNom(page, 'Camille Durand');
    await expect(page.locator('#firstName')).toHaveValue('Camille');

    const traces = await page.evaluate(() =>
      JSON.stringify([location.href, history.state, { ...localStorage }, { ...sessionStorage }]),
    );
    expect(traces).not.toMatch(/Camille|Durand/);
  });

  test('ACC-3 · après l’envoi, le nom ne revient pas dans le formulaire', async ({ page }) => {
    await ecrireSonNom(page, 'Camille Durand');
    await remplir(page);
    await envoyer(page);
    await expect(page.getByText('Message envoyé.')).toBeVisible();
    await expect(page.locator('#firstName')).toHaveValue('');

    await page.getByRole('link', { name: 'Tim', exact: true }).first().click();
    await expect(page).toHaveURL(/\/presentation$/);
    await page.goBack();
    await expect(page.locator('#besoin')).toBeVisible();
    await expect(page.locator('#firstName')).toHaveValue('');
  });
});
