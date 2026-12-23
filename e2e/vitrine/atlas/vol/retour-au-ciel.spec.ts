import { expect, test, type Page } from '@playwright/test';
import { attendreAngular, erreursDe } from '../../ouvrir';
import { attendreLaVue } from '../accueil/atlas';
import {
  arriverSurLAccueil,
  attendreEncore,
  choisirMusaium,
  echouerAOuvrirMusaium,
  exigerLAccueil,
  exigerLaFiche,
  instants,
  instantsDeVol,
  lienDe,
  passerEnListe,
  titreDeLaFiche,
} from './vol';

const position = (page: Page): Promise<number> => page.evaluate(() => Math.round(scrollY));

async function revenir(page: Page): Promise<void> {
  await page.goBack();
  await exigerLAccueil(page);
}

async function rouvrirLAccueil(page: Page): Promise<void> {
  await page.locator('a[app-marque]').first().click();
  await exigerLAccueil(page);
  await attendreLaVue(page, 'ciel');
}

async function exigerUnSimpleSuivant(page: Page): Promise<void> {
  const depuis = (await instants(page)).length;
  await page.goForward();
  await exigerLAccueil(page);
  await attendreLaVue(page, 'ciel');
  await attendreEncore(page, 300);
  await expect(lienDe(page, 'Musaium')).not.toBeFocused();
  expect((await instants(page)).slice(depuis).every(({ vol }) => vol === null)).toBe(true);
}

async function exigerUnSimpleSuivantDepuisLaFiche(page: Page): Promise<void> {
  await page.goBack();
  await expect(titreDeLaFiche(page, 'Musaium')).toBeVisible();
  await exigerUnSimpleSuivant(page);
}

async function revenirAMusaium(page: Page): Promise<void> {
  await revenir(page);
  await expect(lienDe(page, 'Musaium')).toBeFocused();
}

test.describe('VOL-2 · le retour ramène à la même constellation', () => {
  test.beforeEach(async ({ page }) => {
    await arriverSurLAccueil(page);
  });

  for (const [ecran, viewport] of [
    ['ordinateur', { width: 1440, height: 813 }],
    ['téléphone', { width: 390, height: 664 }],
  ] as const) {
    test.describe(ecran, () => {
      test.use({ viewport });

      test('VOL-2 · ouverte dans le ciel : même vue, même position, focus au même lien, sans vignette animée', async ({
        page,
      }) => {
        const musaium = lienDe(page, 'Musaium');
        await musaium.evaluate((lien) =>
          lien.scrollIntoView({ block: 'center', behavior: 'instant' }),
        );
        const avant = await position(page);
        await musaium.click();
        await exigerLaFiche(page, 'musaium', 'Musaium');
        const aller = (await instants(page)).length;

        await revenir(page);
        await expect(musaium).toBeFocused();
        await attendreLaVue(page, 'ciel');
        await expect(page.locator('html')).not.toHaveAttribute('data-vol');
        expect(Math.abs((await position(page)) - avant)).toBeLessThanOrEqual(2);
        const retour = (await instants(page)).slice(aller);
        expect(retour.some(({ vol }) => vol === 'retour')).toBe(true);
        expect(Math.max(...retour.map(({ vignettes }) => vignettes))).toBe(0);
      });

      test('VOL-2 · ouverte dans la liste : la liste, focus au même lien', async ({ page }) => {
        await passerEnListe(page);
        await choisirMusaium(page);

        await revenir(page);
        await expect(lienDe(page, 'Musaium')).toBeFocused();
        await attendreLaVue(page, 'liste');
        expect(await instantsDeVol(page)).toEqual([]);
      });
    });
  }

  test('VOL-2 · ouverte par la carte du bas de page : la carte à sa position, transition de vignette', async ({
    page,
  }) => {
    const carte = page.locator('.proj-link[href$="/projets/musaium"]');
    await carte.evaluate((lien) => lien.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const avant = await position(page);
    await carte.click();
    await expect(titreDeLaFiche(page, 'Musaium')).toBeVisible();
    await expect(titreDeLaFiche(page, 'Musaium')).not.toBeFocused();
    const aller = (await instants(page)).length;

    await revenir(page);
    await expect.poll(async () => Math.abs((await position(page)) - avant)).toBeLessThanOrEqual(2);
    await expect(lienDe(page, 'Musaium')).not.toBeFocused();
    const retour = (await instants(page)).slice(aller);
    expect(retour.every(({ vol }) => vol === null)).toBe(true);
    expect(Math.max(...retour.map(({ vignettes }) => vignettes))).toBeGreaterThan(0);
  });

  test('VOL-2 · fiche rechargée puis Précédent : l accueil, sans erreur', async ({ page }) => {
    const erreurs = erreursDe(page);
    await choisirMusaium(page);
    await page.reload();
    await attendreAngular(page);
    await expect(titreDeLaFiche(page, 'Musaium')).toBeVisible();
    await expect(titreDeLaFiche(page, 'Musaium')).not.toBeFocused();

    await revenir(page);
    await attendreLaVue(page, 'ciel');
    await expect(lienDe(page, 'Musaium')).toBeVisible();
    expect(erreurs).toEqual([]);
  });

  test('VOL-2 · Suivant vers un autre accueil : sa position, ni vol ni focus rendu au ciel', async ({
    page,
  }) => {
    await choisirMusaium(page);
    await rouvrirLAccueil(page);
    await page
      .locator('.proj-link[href$="/projets/musaium"]')
      .evaluate((lien) => lien.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const avant = await position(page);
    await page.goBack();
    await expect(titreDeLaFiche(page, 'Musaium')).toBeVisible();
    await expect(titreDeLaFiche(page, 'Musaium')).not.toBeFocused();

    await exigerUnSimpleSuivant(page);
    await expect.poll(async () => Math.abs((await position(page)) - avant)).toBeLessThanOrEqual(2);
  });

  test('VOL-2 · Précédent, Suivant, Précédent : le focus revient encore au même lien', async ({
    page,
  }) => {
    await choisirMusaium(page);
    await revenirAMusaium(page);
    await page.goForward();
    await expect(titreDeLaFiche(page, 'Musaium')).toBeVisible();

    await revenirAMusaium(page);
  });

  test('VOL-2 · deux accueils, deux fois Musaium : Suivant depuis la première fiche ne rend pas le ciel', async ({
    page,
  }) => {
    await choisirMusaium(page);
    await rouvrirLAccueil(page);
    await choisirMusaium(page);
    await revenirAMusaium(page);
    await exigerUnSimpleSuivantDepuisLaFiche(page);
  });

  test('VOL-2 · fiche rechargée, logo, Précédent, Suivant : ni vol ni focus rendu au ciel', async ({
    page,
  }) => {
    await choisirMusaium(page);
    await page.reload();
    await attendreAngular(page);
    await rouvrirLAccueil(page);
    await exigerUnSimpleSuivantDepuisLaFiche(page);
  });

  test('VOL-2 · fiche ouverte après un chargement en échec, puis Précédent : focus au même lien', async ({
    page,
  }) => {
    await echouerAOuvrirMusaium(page);
    await choisirMusaium(page);

    await revenirAMusaium(page);
  });
});
