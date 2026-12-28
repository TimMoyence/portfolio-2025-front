import { expect, test } from '@playwright/test';
import { baseSsr } from '../../../porte-ssr';
import { erreursDe, ouvrir } from '../../ouvrir';
import {
  arriverSurLAccueil,
  attendreEncore,
  choisirMusaium,
  exigerLAccueil,
  exigerLaFiche,
  lienDe,
  titreDeLaFiche,
} from './vol';

test.describe('VOL-4 · le dernier choix l emporte', () => {
  let erreurs: readonly string[];
  let chemins: string[];

  test.beforeEach(async ({ page }) => {
    erreurs = erreursDe(page);
    await ouvrir(page, `${baseSsr}/fr/offer`);
    await arriverSurLAccueil(page);
    chemins = [];
    page.on('framenavigated', (cadre) => chemins.push(new URL(cadre.url()).pathname));
    await lienDe(page, 'Musaium').click();
    await expect(page.locator('html')).toHaveAttribute('data-vol', 'aller');
  });

  test.afterEach(() => {
    expect(erreurs).toEqual([]);
  });

  test('VOL-4 · Musaium puis aussitôt Gestion de chais : la fiche Gestion de chais seule', async ({
    page,
  }) => {
    await lienDe(page, 'Gestion de chais').click();
    await exigerLaFiche(page, 'gestion-de-chais', 'Gestion de chais');

    expect(chemins).toEqual(['/fr/projets/gestion-de-chais']);
  });

  test('VOL-4 · Musaium deux fois : une fiche, une seule entrée d historique', async ({ page }) => {
    await choisirMusaium(page);
    expect(chemins).toEqual(['/fr/projets/musaium']);

    await page.goBack();
    await exigerLAccueil(page);
  });

  test('VOL-4 · Musaium puis Contact au menu : /contact', async ({ page }) => {
    await page.locator('.asili-nav a[href*="/contact"]').first().click();
    await expect(page).toHaveURL(/\/contact(\?|$)/);
    await expect(page.locator('html')).not.toHaveAttribute('data-vol');
    await attendreEncore(page, 1500);

    expect(chemins).toEqual(['/fr/contact']);
    await expect(page.locator('main')).toHaveCSS('opacity', '1');
  });

  test('VOL-4 · Musaium puis Précédent avant l arrivée : jamais la fiche Musaium', async ({
    page,
  }) => {
    await page.goBack();
    await expect(page).toHaveURL(/\/offer$/);
    await attendreEncore(page, 1500);

    await expect(page).toHaveURL(/\/offer$/);
    await expect(titreDeLaFiche(page, 'Musaium')).toHaveCount(0);
    expect(chemins).not.toContain('/fr/projets/musaium');
  });

  test('VOL-4 · Musaium puis le logo : l accueil reste, le ciel revient', async ({ page }) => {
    await page.locator('a[app-marque]').first().click();
    await expect(page.locator('html')).not.toHaveAttribute('data-vol');
    await attendreEncore(page, 1500);

    await exigerLAccueil(page);
    await expect(page.locator('main')).toHaveCSS('opacity', '1');
    expect(chemins).not.toContain('/fr/projets/musaium');
  });
});
