import { expect, test } from '@playwright/test';
import { zAuthMessageResponseDto, zInscriptionDto } from '../../../contrat/zod.gen';
import { intercepterApi, servirJson, servirSansContenu } from '../../fixtures';
import { attendreAngular } from '../../vitrine/ouvrir';

const MOT_DE_PASSE = 'Autre-essai-34!';

test('INS-1 · sans les conditions acceptées, l’inscription dit ce qui manque et n’envoie rien', async ({
  page,
}) => {
  const envois: unknown[] = [];
  await intercepterApi(page, (route, chemin) => {
    if (!chemin.endsWith('/auth/register')) return servirSansContenu(route);
    envois.push(zInscriptionDto.parse(route.request().postDataJSON()));
    return servirJson(route, zAuthMessageResponseDto, { message: 'ok' }, 201);
  });
  await page.goto('/register');
  await attendreAngular(page);
  await page.locator('#reg-firstName').fill('Camille');
  await page.locator('#reg-lastName').fill('Exemple');
  await page.locator('#reg-email').fill('camille@exemple.test');
  await page.locator('#reg-password').fill(MOT_DE_PASSE);
  await page.locator('#reg-verifPassword').fill(MOT_DE_PASSE);
  const conditions = page.locator('input[name="acceptTerms"]');
  const refus = page.locator('#conditions-erreur');
  await expect(refus).toHaveCount(0);

  await page.locator('.auth-submit').click();

  await expect(refus).toHaveText('Ce champ est obligatoire.');
  await expect(conditions).toHaveAttribute('aria-describedby', 'conditions-erreur');
  expect(envois).toEqual([]);

  await conditions.check();
  await expect(refus).toHaveCount(0);
  await page.locator('.auth-submit').click();

  await expect.poll(() => envois).toHaveLength(1);
});
