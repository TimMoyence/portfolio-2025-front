import { expect, test, type Page, type Route } from '@playwright/test';
import {
  zAuthMessageResponseDto,
  zAuthResponseDto,
  zChangePasswordDto,
  zLoginDto,
  zResetPasswordDto,
  zSetPasswordDto,
  zUpdateProfileDto,
  zUserResponseDto,
} from '../../../contrat/zod.gen';
import {
  buildAuthSession,
  buildAuthUser,
  buildLoginCredentials,
} from '../../../src/testing/factories/auth.factory';
import { intercepterApi, servirJson, servirRefus, servirSansContenu } from '../../fixtures';
import { ORDINATEUR, TELEPHONE, sansContenu } from '../../vitrine/ouvrir';
import { JETON, exigerLeNouvelHabillage } from './habillage';

type Compte = NonNullable<Parameters<typeof buildAuthUser>[0]>;

const SAISIE = buildLoginCredentials({ email: 'camille@exemple.test' });
const NOUVEAU = 'Autre-essai-34!';
const MESSAGE = { message: 'ok' };

const ouvrirAvecUnCompte = async (page: Page, compte: Compte = {}): Promise<unknown[]> => {
  const envois: unknown[] = [];
  const utilisateur = buildAuthUser(compte);
  await intercepterApi(page, (route, chemin) => {
    const geste = chemin.split('/auth/')[1];
    if (geste === 'refresh') {
      return servirJson(route, zAuthResponseDto, buildAuthSession({ user: utilisateur }));
    }
    if (geste === 'logout') {
      envois.push(geste);
      return servirJson(route, zAuthMessageResponseDto, MESSAGE);
    }
    if (geste === undefined) return servirSansContenu(route);
    if (geste === 'me') return servirJson(route, zUserResponseDto, utilisateur);
    const corps = route.request().postDataJSON() as Record<string, unknown>;
    envois.push([geste, corps]);
    return servirJson(
      route,
      zUserResponseDto,
      zUserResponseDto.parse(buildAuthUser({ ...compte, ...corps })),
    );
  });
  await page.goto('/profil');
  await expect(page.locator('.pf-avatar')).toBeVisible();
  return envois;
};

const seConnecter = async (
  page: Page,
  chemin: string,
  repondre: (route: Route) => Promise<void>,
): Promise<unknown[]> => {
  const envois: unknown[] = [];
  await intercepterApi(page, (route, adresse) => {
    if (!adresse.endsWith('/auth/login')) return servirSansContenu(route);
    envois.push(zLoginDto.parse(route.request().postDataJSON()));
    return repondre(route);
  });
  await page.goto(chemin);
  await exigerLeNouvelHabillage(page, page.locator('#login-email'));
  await page.locator('#login-email').fill(SAISIE.email);
  await page.locator('#login-password').fill(SAISIE.password);
  await page.locator('.auth-submit').click();
  return envois;
};

const ouvrirLaSession = (route: Route): Promise<void> =>
  servirJson(route, zAuthResponseDto, buildAuthSession());

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const taille of [TELEPHONE, ORDINATEUR]) {
  test.describe(`CPT-1 · les comptes à ${taille.width} px`, () => {
    test.use({ viewport: taille });

    test('CPT-1 · /login : e-mail, mot de passe, Google et mot de passe oublié', async ({
      page,
    }) => {
      await sansContenu(page);
      await page.goto('/login');

      await exigerLeNouvelHabillage(page, page.locator('#login-email'));
      await expect(page.locator('#login-email')).toBeInViewport();
      await expect(page.locator('#login-password')).toBeVisible();
      await expect(page.locator('.auth-google')).toBeVisible();
      await expect(page.locator('main a[href="/forgot-password"]')).toBeVisible();
    });

    test('CPT-1 · /register : conditions et confidentialité liées', async ({ page }) => {
      await sansContenu(page);
      await page.goto('/register');

      await exigerLeNouvelHabillage(page, page.locator('#reg-email'));
      await expect(page.locator('main form a[href="/terms"]')).toBeVisible();
      await expect(page.locator('main form a[href="/privacy"]')).toBeVisible();
    });

    test('CPT-1 · /forgot-password : la demande de lien', async ({ page }) => {
      await sansContenu(page);
      await page.goto('/forgot-password');

      await exigerLeNouvelHabillage(page, page.locator('#email'));
      await expect(page.locator('main a[href="/login"]')).toBeVisible();
    });

    test('CPT-1 · /profil : les informations, le mot de passe et la session', async ({ page }) => {
      await ouvrirAvecUnCompte(page);

      await exigerLeNouvelHabillage(page, page.locator('#currentPassword'));
      await expect(page.locator('main').getByText('test@example.com').first()).toBeVisible();
      await expect(page.locator('main').getByRole('button', { name: 'Modifier' })).toHaveCount(2);
      await expect(
        page.locator('main').getByRole('button', { name: 'Se déconnecter' }),
      ).toBeVisible();
    });
  });
}

test.describe('CPT-1 · les services des comptes', () => {
  test('CPT-1 · connexion réussie : l’accueil', async ({ page }) => {
    const envois = await seConnecter(page, '/login', ouvrirLaSession);

    await expect(page).toHaveURL('/');
    expect(envois).toEqual([SAISIE]);
  });

  test('CPT-1 · connexion réussie avec returnUrl : la page demandée', async ({ page }) => {
    await seConnecter(page, '/login?returnUrl=%2Fprofil', ouvrirLaSession);

    await expect(page).toHaveURL('/profil');
  });

  test('CPT-1 · connexion refusée : un message, sur place', async ({ page }) => {
    await seConnecter(page, '/login', (route) =>
      servirRefus(route, 401, { message: 'Identifiants invalides', statusCode: 401 }),
    );

    await expect(page.locator('main form [role="alert"]')).not.toBeEmpty();
    await expect(page).toHaveURL('/login');
  });

  test('CPT-1 · /profil : modifier ses informations', async ({ page }) => {
    const envois = await ouvrirAvecUnCompte(page);
    await exigerLeNouvelHabillage(page, page.locator('#currentPassword'));
    await page.locator('main').getByRole('button', { name: 'Modifier' }).first().click();
    await page.locator('#editFirstName').fill('Camille');
    await page.locator('main').getByRole('button', { name: 'Enregistrer' }).click();

    await expect(page.locator('main [role="status"]')).toHaveText('Profil mis à jour avec succès.');
    await expect(page.locator('main h1')).toContainText('Camille');
    const corps = { firstName: 'Camille', lastName: 'Dupont', phone: null, locale: 'fr' };
    expect(envois).toEqual([['profile', corps]]);
    expect(zUpdateProfileDto.parse(corps)).toEqual(corps);
  });

  test('CPT-1 · /profil : changer son mot de passe', async ({ page }) => {
    const envois = await ouvrirAvecUnCompte(page);
    await exigerLeNouvelHabillage(page, page.locator('#currentPassword'));
    await page.locator('#currentPassword').fill(SAISIE.password);
    await page.locator('#changeNewPassword').fill(NOUVEAU);
    await page.locator('main form button[type="submit"]').click();

    await expect(page.locator('main [role="status"]')).toHaveText(
      'Mot de passe modifié avec succès.',
    );
    const corps = { currentPassword: SAISIE.password, newPassword: NOUVEAU };
    expect(envois).toEqual([['change-password', corps]]);
    expect(zChangePasswordDto.parse(corps)).toEqual(corps);
  });

  test('CPT-1 · /profil sans mot de passe : en définir un', async ({ page }) => {
    const envois = await ouvrirAvecUnCompte(page, { hasPassword: false });
    await exigerLeNouvelHabillage(page, page.locator('#newPassword'));
    await expect(page.locator('#currentPassword')).toHaveCount(0);
    await page.locator('#newPassword').fill(NOUVEAU);
    await page.locator('main form button[type="submit"]').click();

    const corps = { newPassword: NOUVEAU };
    await expect.poll(() => envois).toEqual([['set-password', corps]]);
    expect(zSetPasswordDto.parse(corps)).toEqual(corps);
  });

  test('CPT-1 · /profil : se déconnecter ramène à l’accueil', async ({ page }) => {
    const envois = await ouvrirAvecUnCompte(page);
    await exigerLeNouvelHabillage(page, page.locator('#currentPassword'));
    await page.locator('main').getByRole('button', { name: 'Se déconnecter' }).click();

    await expect(page).toHaveURL('/');
    expect(envois).toEqual(['logout']);
  });

  test('CPT-1 · /reset-password avec un jeton : le nouveau mot de passe part', async ({ page }) => {
    const envois: unknown[] = [];
    await intercepterApi(page, (route, chemin) => {
      if (!chemin.endsWith('/auth/reset-password')) return servirSansContenu(route);
      envois.push(zResetPasswordDto.parse(route.request().postDataJSON()));
      return servirJson(route, zAuthMessageResponseDto, MESSAGE);
    });
    await page.goto(`/reset-password?token=${JETON}`);
    await exigerLeNouvelHabillage(page, page.locator('#newPassword'));
    await page.locator('#newPassword').fill(NOUVEAU);
    await page.locator('#confirmPassword').fill(NOUVEAU);
    await page.locator('.auth-submit').click();

    await expect(page.locator('main [role="status"]')).toContainText('Mot de passe réinitialisé');
    await expect(page.locator('main [role="status"] a[href="/login"]')).toBeVisible();
    expect(envois).toEqual([{ token: JETON, newPassword: NOUVEAU }]);
  });

  test('CPT-1 · /verify-email avec un jeton : l’adresse est vérifiée', async ({ page }) => {
    const jetons: (string | null)[] = [];
    await intercepterApi(page, (route, chemin) => {
      if (!chemin.endsWith('/auth/verify-email')) return servirSansContenu(route);
      jetons.push(new URL(route.request().url()).searchParams.get('token'));
      return servirJson(route, zAuthMessageResponseDto, MESSAGE);
    });
    await page.goto(`/verify-email?token=${JETON}`);

    await expect(page.locator('main [role="status"]')).toContainText('votre compte est activé');
    await exigerLeNouvelHabillage(page, page.locator('.auth-success'));
    expect(jetons).toEqual([JETON]);
  });

  test('CPT-1 · /profil sans compte : jamais le profil, la connexion', async ({ page }) => {
    await sansContenu(page);
    await page.goto('/profil');

    await expect(page).toHaveURL('/login?returnUrl=%2Fprofil');
    await exigerLeNouvelHabillage(page, page.locator('#login-email'));
    await expect(page.locator('.pf-avatar')).toHaveCount(0);
  });

  test('CPT-1 · les progrès sans rôle admin : jamais la page', async ({ page }) => {
    await ouvrirAvecUnCompte(page);
    await expect(page.locator('main a[href="/profil/progres-des-formations"]')).toHaveCount(0);
    await page.goto('/profil/progres-des-formations');

    await expect(page).toHaveURL('/contact?reason=access&app=admin');
    await expect(page.locator('app-progres')).toHaveCount(0);
  });
});
