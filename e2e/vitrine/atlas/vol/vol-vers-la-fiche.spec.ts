import { expect, test } from '@playwright/test';
import { NUIT } from '../../../palette/nuit';
import { baseSsr } from '../../../porte-ssr';
import { ouvrir } from '../../ouvrir';
import {
  arriverSurLAccueil,
  attendreEncore,
  choisirMusaium,
  echouerAOuvrirMusaium,
  exigerLAccueil,
  exigerLaFiche,
  exigerLaLyreDerriereLaTete,
  instants,
  instantsDeVol,
  lienDe,
  passerEnListe,
  retenirLesScripts,
  titreDeLaFiche,
} from './vol';

test.use({ viewport: { width: 1440, height: 813 } });

test.describe('VOL-1 · le ciel vole jusqu à la fiche', () => {
  test.beforeEach(async ({ page }) => {
    await arriverSurLAccueil(page);
  });

  test('VOL-1 · Musaium choisi : un vol de 1,5 s au plus sur la nuit, puis la fiche, titre au focus, la Lyre derrière', async ({
    page,
  }) => {
    await choisirMusaium(page);

    const vol = await instantsDeVol(page);
    expect(vol.length).toBeGreaterThan(5);
    expect(vol.at(-1)!.temps - vol[0].temps).toBeLessThanOrEqual(1500);
    expect(new Set((await instants(page)).map(({ fond }) => fond))).toEqual(new Set([NUIT]));
    expect(Math.max(...vol.map(({ vignettes }) => vignettes))).toBe(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-vol');
    await exigerLaLyreDerriereLaTete(page);
  });

  test('VOL-1 · fiche lente : elle se charge dès le choix, le ciel reste arrivé sur la Lyre', async ({
    page,
  }) => {
    const liberer = await retenirLesScripts(page);
    const demande = page.waitForRequest(/\.js(\?|$)/, { timeout: 600 });
    await lienDe(page, 'Musaium').click();
    await demande;
    await attendreEncore(page, 1600);

    await exigerLAccueil(page);
    await expect(page.locator('html')).toHaveAttribute('data-vol', 'aller');
    await exigerLaLyreDerriereLaTete(page);

    await liberer();
    await exigerLaFiche(page, 'musaium', 'Musaium');
  });

  test('VOL-1 · chargement en échec : le ciel revient et le lien se choisit de nouveau', async ({
    page,
  }) => {
    await echouerAOuvrirMusaium(page);
    await expect(page.locator('main')).toHaveCSS('opacity', '1');
    await exigerLAccueil(page);

    await choisirMusaium(page);
  });

  test('VOL-1 · choisi dans la liste : la fiche sans vol, titre au focus', async ({ page }) => {
    await passerEnListe(page);
    await choisirMusaium(page);

    expect(await instantsDeVol(page)).toEqual([]);
  });

  test('VOL-1 · Cmd, Ctrl, Maj ou clic du milieu : aucun vol dans l onglet courant', async ({
    page,
  }) => {
    const musaium = lienDe(page, 'Musaium');
    for (const touche of ['Meta', 'Control', 'Shift'] as const) {
      await musaium.click({ modifiers: [touche] });
    }
    await musaium.click({ button: 'middle' });
    await attendreEncore(page, 400);

    expect(await instantsDeVol(page)).toEqual([]);
    await exigerLAccueil(page);
    await musaium.click();
    await expect(page.locator('html')).toHaveAttribute('data-vol', 'aller');
  });

  test('VOL-1 · fiche ouverte directement : la Lyre derrière le titre, aucun vol, focus laissé en place', async ({
    page,
  }) => {
    await ouvrir(page, `${baseSsr}/fr/projets/musaium`);
    await exigerLaLyreDerriereLaTete(page);

    expect(await instantsDeVol(page)).toEqual([]);
    await expect(titreDeLaFiche(page, 'Musaium')).not.toBeFocused();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });
});
