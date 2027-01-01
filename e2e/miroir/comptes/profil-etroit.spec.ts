import { expect, test } from '@playwright/test';
import { zAuthResponseDto } from '../../../contrat/zod.gen';
import { buildAuthSession, buildAuthUser } from '../../../src/testing/factories/auth.factory';
import { intercepterApi, servirJson, servirSansContenu } from '../../fixtures';
import { ETROIT, debordement } from '../../vitrine/ouvrir';

test('PRO-1 · un e-mail long tient au profil, lu comme modifié, à 320 px', async ({ page }) => {
  const user = buildAuthUser({
    email: 'maximilienne.vandenbroucke@etablissement-superieur.example.com',
  });
  await page.setViewportSize(ETROIT);
  await intercepterApi(page, (route, chemin) =>
    chemin.endsWith('/auth/refresh')
      ? servirJson(route, zAuthResponseDto, buildAuthSession({ user }))
      : servirSansContenu(route),
  );
  await page.goto('/profil');
  await expect(page.locator('.pf-avatar')).toBeVisible();
  expect(await debordement(page)).toBeLessThanOrEqual(0);

  await page.locator('main').getByRole('button', { name: 'Modifier' }).first().click();
  const prenom = page.locator('#editFirstName');
  await expect(prenom).toBeVisible();

  expect(await debordement(page)).toBeLessThanOrEqual(0);
  const bord = await prenom.evaluate((champ) => champ.getBoundingClientRect().right);
  expect(bord).toBeLessThanOrEqual(ETROIT.width - 20);
});
