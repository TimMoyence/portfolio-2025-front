import { expect, test, type Locator, type Page } from '@playwright/test';
import { zAbonnementNewsletterResponseDto as abonnementServi } from '../../../contrat/zod.gen';
import { intercepterApi, servirJson, servirSansContenu } from '../../fixtures';
import { installerLePupitre, SESSION, SLUG } from '../../palette/pupitre';
import { attendreAngular, ouvrir, sansContenu } from '../../vitrine/ouvrir';

const MESSAGE_DU_SERVEUR = 'Un e-mail de confirmation vous attend.';

const pied = (page: Page): Locator => page.getByRole('contentinfo');

const menu = (page: Page): Locator =>
  page.getByRole('navigation', { name: 'Navigation principale' });

const preparerLaNewsletter = async (page: Page): Promise<{ readonly envois: unknown[] }> => {
  const envois: unknown[] = [];
  await intercepterApi(page, async (route, chemin, methode) => {
    if (methode === 'POST' && chemin.endsWith('/newsletter/subscribe')) {
      envois.push(route.request().postDataJSON());
      await servirJson(route, abonnementServi, { message: MESSAGE_DU_SERVEUR }, 201);
      return;
    }
    await servirSansContenu(route);
  });
  await ouvrir(page, '/');
  await attendreAngular(page);
  await pied(page).locator('input[type="email"]').fill('lecteur@exemple.fr');
  return { envois };
};

test.describe('LIEU-6 · le pied de page garde ce qui sert', () => {
  test('LIEU-6 · coordonnées, pages légales, diagnostic et réseaux', async ({ page }) => {
    await sansContenu(page);
    await ouvrir(page, '/');

    for (const texte of [
      'contact@asilidesign.fr',
      '+33 6 98 50 32 82',
      'Allée Serr, 33100 Bordeaux',
    ]) {
      await expect(pied(page).getByRole('link', { name: texte })).toBeVisible();
    }
    for (const adresse of [
      '/terms',
      '/privacy',
      '/growth-audit',
      'https://www.linkedin.com/in/tim-moyence',
      'https://www.facebook.com/tim.moyence/',
    ]) {
      await expect(pied(page).locator(`a[href="${adresse}"]`).first()).toBeVisible();
    }
  });

  test('LIEU-6 · les liens du pied se touchent au doigt', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await sansContenu(page);
    await ouvrir(page, '/');

    const hauteurs = await pied(page)
      .locator('nav a, address a, [data-testid="legal-links"] a')
      .evaluateAll((liens) => liens.map((lien) => lien.getBoundingClientRect().height));
    expect(hauteurs.length).toBeGreaterThan(8);
    expect(Math.min(...hauteurs)).toBeGreaterThanOrEqual(44);
  });

  test('LIEU-6 · newsletter : e-mail et accord envoyés, le message du serveur s’affiche', async ({
    page,
  }) => {
    const { envois } = await preparerLaNewsletter(page);
    await pied(page).locator('[data-newsletter-consentement]').check();
    await pied(page).getByRole('button', { name: 'S’abonner' }).click();

    await expect(pied(page).getByRole('status')).toHaveText(MESSAGE_DU_SERVEUR);
    expect(envois).toEqual([expect.objectContaining({ email: 'lecteur@exemple.fr' })]);
  });

  test('LIEU-6 · newsletter sans accord : rien ne part', async ({ page }) => {
    const { envois } = await preparerLaNewsletter(page);

    await expect(pied(page).getByRole('button', { name: 'S’abonner' })).toBeDisabled();
    await pied(page).locator('input[type="email"]').press('Enter');
    await page.waitForLoadState('networkidle');
    expect(envois).toEqual([]);
  });

  test('LIEU-6 · le bandeau des cookies ne revient pas une fois lu', async ({ page }) => {
    await sansContenu(page);
    await ouvrir(page, '/');
    await page.getByTestId('bandeau-cookies-compris').click();
    await expect(page.locator('app-cookie-banner')).toBeAttached();

    await page.reload();
    await attendreAngular(page);
    await expect(page.locator('app-cookie-banner')).toBeAttached();
    await expect(page.getByTestId('bandeau-cookies-compris')).toHaveCount(0);
  });
});

test.describe('LIEU-6 · les séances gardent leur cadre', () => {
  test('LIEU-6 · la synthèse garde le menu et le pied de page', async ({ page }) => {
    await installerLePupitre(page);
    await page.goto(`/cours/seance/${SESSION}/synthese`);
    await expect(page.locator('main h1, main h2').first()).toBeVisible();

    await expect(menu(page)).toBeVisible();
    await expect(pied(page)).toBeVisible();
  });

  for (const chemin of [
    '/cours/rejoindre',
    `/cours/presenter/${SLUG}`,
    `/cours/presenter/${SLUG}/scene/${SESSION}`,
    `/cours/presenter/${SLUG}/livret`,
  ]) {
    test(`LIEU-6 · ${chemin} : ni menu, ni pied de page`, async ({ page }) => {
      await installerLePupitre(page);
      await page.goto(chemin);
      await attendreAngular(page);
      await expect(page).toHaveURL(new RegExp(`${chemin}$`));
      await expect(page.locator('main router-outlet + *')).toBeAttached();

      await expect(menu(page)).toHaveCount(0);
      await expect(pied(page)).toHaveCount(0);
    });
  }
});
