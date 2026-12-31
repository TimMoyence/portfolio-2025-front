import { expect, test, type Locator, type Page } from '@playwright/test';
import { zAuthResponseDto } from '../../../contrat/zod.gen';
import { intercepterApi, MOCK_SESSION, servirJson, servirSansContenu } from '../../fixtures';
import { attendreAngular, ORDINATEUR, ouvrir, sansContenu, TELEPHONE } from '../../vitrine/ouvrir';

const ENTREES = [
  ['Travaux', '/projets'],
  ['Créer un site', '/offer'],
  ['Apprendre', '/formations'],
  ['Journal', '/articles'],
  ['Tim', '/presentation'],
  ['Contact', '/contact'],
];

const menu = (page: Page): Locator =>
  page.getByRole('navigation', { name: 'Navigation principale' });

const entrees = (page: Page): Locator => menu(page).locator('[data-menu] a');

const nomsEtAdresses = (liens: Locator): Promise<string[][]> =>
  liens.evaluateAll((elements) =>
    elements.map((lien) => [lien.textContent?.trim() ?? '', lien.getAttribute('href') ?? '']),
  );

const bouton = (page: Page): Locator => menu(page).getByRole('button', { name: /^(Menu|Fermer)$/ });

const connecter = (page: Page): Promise<void> =>
  intercepterApi(page, (route, chemin) =>
    chemin.endsWith('/auth/refresh')
      ? servirJson(route, zAuthResponseDto, MOCK_SESSION)
      : servirSansContenu(route),
  );

test.describe('LIEU-5 · sur ordinateur', () => {
  test.use({ viewport: ORDINATEUR });

  test('LIEU-5 · six entrées visibles, dans l’ordre du parcours', async ({ page }) => {
    await sansContenu(page);
    await ouvrir(page, '/');

    expect(await nomsEtAdresses(entrees(page))).toEqual(ENTREES);
    for (const entree of await entrees(page).all()) await expect(entree).toBeVisible();
    await expect(bouton(page)).toBeHidden();
  });

  for (const [chemin, attendu] of [
    ['/projets/musaium', ['Travaux']],
    ['/', []],
    ['/growth-audit', []],
  ] as const) {
    test(`LIEU-5 · sur ${chemin}, entrée signalée : ${attendu.join() || 'aucune'}`, async ({
      page,
    }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      await attendreAngular(page);

      await expect(entrees(page)).toHaveCount(ENTREES.length);
      await expect(menu(page).locator('[data-menu] a[aria-current]')).toHaveText([...attendu]);
    });
  }

  test('LIEU-5 · la langue suit la page ouverte', async ({ page }) => {
    await sansContenu(page);
    await ouvrir(page, '/projets');
    await attendreAngular(page);
    await page.locator('main a[href$="/projets/musaium"]').first().click();
    await expect(page).toHaveURL(/\/projets\/musaium$/);

    await expect(menu(page).getByText('EN', { exact: true })).toHaveAttribute(
      'href',
      '/en/projets/musaium',
    );
  });

  test('LIEU-5 · un visiteur peut se connecter', async ({ page }) => {
    await sansContenu(page);
    await ouvrir(page, '/');

    await expect(menu(page).locator('a[href="/login"]')).toBeVisible();
    await expect(menu(page).getByRole('button', { name: 'Déconnexion' })).toHaveCount(0);
  });

  test('LIEU-5 · un membre atteint son profil et sa déconnexion', async ({ page }) => {
    await connecter(page);
    await ouvrir(page, '/profil');

    await expect(menu(page).getByRole('link', { name: 'Profil' })).toHaveAttribute(
      'href',
      '/profil',
    );
    await expect(menu(page).getByRole('button', { name: 'Déconnexion' })).toBeVisible();
    await expect(menu(page).locator('a[href="/login"]')).toHaveCount(0);
  });

  for (const chemin of [
    '/',
    '/offer',
    '/presentation',
    '/projets/atlanticbike',
    '/adresse-inconnue',
  ]) {
    test(`LIEU-5 · ${chemin} : un lien vers /projets dit « travaux »`, async ({ page }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      const liens = page.locator('main a[href$="/projets"]');

      await expect(liens.first()).toBeVisible();
      for (const texte of await liens.allInnerTexts()) {
        expect(texte).toMatch(/travaux/i);
        expect(texte).not.toMatch(/réalisations/i);
      }
    });
  }

  test('LIEU-5 · menu, pied de page et fil d’Ariane donnent un seul nom par page', async ({
    page,
  }) => {
    await sansContenu(page);
    await ouvrir(page, '/projets/musaium');
    await attendreAngular(page);
    const noms = new Map(ENTREES.map(([nom, adresse]) => [adresse, nom]));

    const duPied = (await nomsEtAdresses(page.locator('footer a'))).filter(([, adresse]) =>
      noms.has(adresse),
    );
    expect(duPied.length).toBeGreaterThan(0);
    for (const [nom, adresse] of duPied) expect(nom).toBe(noms.get(adresse));

    const blocs = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((script) => script.textContent ?? ''));
    expect(blocs.find((bloc) => bloc.includes('BreadcrumbList'))).toContain('"name":"Travaux"');
  });
});

test.describe('LIEU-5 · sur téléphone', () => {
  test.use({ viewport: TELEPHONE });

  const ouvrirLeMenu = async (page: Page, chemin = '/'): Promise<void> => {
    await ouvrir(page, chemin);
    await attendreAngular(page);
    await expect(entrees(page).first()).toBeHidden();
    await bouton(page).click();
    await expect(bouton(page)).toHaveText('Fermer');
    await expect(entrees(page).first()).toBeVisible();
  };

  test('LIEU-5 · « Menu » ouvre les mêmes liens, langue et connexion comprises', async ({
    page,
  }) => {
    await sansContenu(page);
    await ouvrirLeMenu(page);

    expect(await nomsEtAdresses(entrees(page))).toEqual(ENTREES);
    for (const entree of await entrees(page).all()) await expect(entree).toBeInViewport();
    await expect(menu(page).getByText('EN', { exact: true })).toBeInViewport();
    await expect(menu(page).locator('a[href="/login"]')).toBeInViewport();
  });

  test('LIEU-5 · un membre y trouve son profil et sa déconnexion', async ({ page }) => {
    await connecter(page);
    await ouvrirLeMenu(page, '/profil');

    await expect(menu(page).getByRole('link', { name: 'Profil' })).toBeInViewport();
    await expect(menu(page).getByRole('button', { name: 'Déconnexion' })).toBeInViewport();
  });

  for (const [geste, fermer] of [
    ['« Fermer »', (page: Page) => bouton(page).click()],
    ['Échap', (page: Page) => page.keyboard.press('Escape')],
  ] as const) {
    test(`LIEU-5 · ${geste} referme le menu et rend le focus au bouton`, async ({ page }) => {
      await sansContenu(page);
      await ouvrirLeMenu(page);
      await entrees(page).first().focus();
      await fermer(page);

      await expect(bouton(page)).toHaveText('Menu');
      await expect(entrees(page).first()).toBeHidden();
      await expect(bouton(page)).toBeFocused();
    });
  }

  test('LIEU-5 · un lien suivi referme le menu', async ({ page }) => {
    await sansContenu(page);
    await ouvrirLeMenu(page);
    await entrees(page).first().click();

    await expect(page).toHaveURL(/\/projets$/);
    await expect(bouton(page)).toHaveText('Menu');
    await expect(entrees(page).first()).toBeHidden();
  });
});
