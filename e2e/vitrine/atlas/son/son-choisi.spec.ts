import { expect, test } from '@playwright/test';
import { baseAnglaise } from '../../../porte-ssr';
import { attendreAngular, erreursDe } from '../../ouvrir';
import { atlas, attendreLaVue, choix } from '../accueil/atlas';
import { choisirMusaium, exigerLAccueil } from '../vol/vol';
import {
  ACTIVER,
  COUPER,
  SILENCE,
  activerLeSon,
  arriverAvecUneEcoute,
  boutonDuSon,
  ecouter,
  exigerLeSilenceAuRetour,
  volume,
} from './son';

test.describe('SON-1 · muet tant que rien n est choisi', () => {
  test('SON-1 · arrivée, défilement et vol : aucun contexte audio', async ({ page }) => {
    await arriverAvecUneEcoute(page);
    await expect(boutonDuSon(page)).toHaveAccessibleName(ACTIVER);
    await page.locator('#guide-titre').scrollIntoViewIfNeeded();
    await choisirMusaium(page);

    expect((await ecouter(page)).etats).toEqual([]);
  });

  test('SON-1 · activer donne un son mesuré sous la saturation, couper le silence', async ({
    page,
  }) => {
    const erreurs = erreursDe(page);
    await arriverAvecUneEcoute(page);
    await activerLeSon(page);
    expect(await volume(page)).toBeLessThan(0.5);

    await boutonDuSon(page, COUPER).click();
    await expect(boutonDuSon(page)).toHaveAccessibleName(ACTIVER);
    await expect(boutonDuSon(page)).toBeFocused();
    await expect.poll(() => volume(page)).toBe(SILENCE);
    expect(erreurs).toEqual([]);
  });

  test('SON-1 · dix appuis de suite : un seul son au plus, et le bouton dit vrai', async ({
    page,
  }) => {
    await arriverAvecUneEcoute(page);
    for (let appui = 0; appui < 9; appui++) await boutonDuSon(page).click();

    await expect(boutonDuSon(page)).toHaveAccessibleName(COUPER);
    await expect
      .poll(async () => (await ecouter(page)).etats.filter((etat) => etat === 'running').length)
      .toBe(1);
    await boutonDuSon(page).click();
    await expect.poll(() => volume(page)).toBe(SILENCE);
  });

  test('SON-1 · fiche ouverte : silence ; retour : « Activer le son »', async ({ page }) => {
    await arriverAvecUneEcoute(page);
    await activerLeSon(page);
    await choisirMusaium(page);
    await expect.poll(() => volume(page)).toBe(SILENCE);

    await page.goBack();
    await exigerLAccueil(page);
    await expect(boutonDuSon(page)).toHaveAccessibleName(ACTIVER);
    expect(await volume(page)).toBe(SILENCE);
  });

  test('SON-1 · page quittée puis restaurée par le navigateur : muet, « Activer le son »', async ({
    page,
  }) => {
    await arriverAvecUneEcoute(page);
    await activerLeSon(page);
    await page.evaluate(() =>
      dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })),
    );
    await exigerLeSilenceAuRetour(page);

    await expect(boutonDuSon(page)).toHaveAccessibleName(ACTIVER);
  });

  for (const width of [390, 1023]) {
    test(`SON-1 · ${width} px : son actif et page défilée, le bouton reste à l écran`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 740 });
      await arriverAvecUneEcoute(page);
      await activerLeSon(page);
      await page.locator('.asili-footer').scrollIntoViewIfNeeded();

      await expect(boutonDuSon(page, COUPER)).toBeInViewport({ ratio: 1 });
      await boutonDuSon(page, COUPER).click();
      await expect.poll(() => volume(page)).toBe(SILENCE);
    });
  }

  test('SON-1 · rechargement : muet, le choix n est écrit nulle part', async ({ page }) => {
    await arriverAvecUneEcoute(page);
    const stockage = () => page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
    const avant = await stockage();
    await activerLeSon(page);
    expect(await stockage()).toBe(avant);

    await page.reload();
    await attendreAngular(page);
    await expect(boutonDuSon(page)).toHaveAccessibleName(ACTIVER);
    expect((await ecouter(page)).etats).toEqual([]);
  });

  test('SON-1 · navigateur sans audio : aucun bouton', async ({ page }) => {
    await arriverAvecUneEcoute(page);
    await expect(boutonDuSon(page)).toHaveCount(1);
    await page.addInitScript(() => Reflect.deleteProperty(window, 'AudioContext'));
    await page.reload();
    await attendreAngular(page);
    await attendreLaVue(page, 'ciel');

    await expect(boutonDuSon(page)).toHaveCount(0);
  });

  test('SON-1 · en anglais : « Turn sound on » puis « Turn sound off »', async ({ page }) => {
    await arriverAvecUneEcoute(page, `${baseAnglaise}/en`, { anglaise: true });
    await page.getByRole('button', { name: 'Turn sound on' }).click();

    await expect(page.getByRole('button', { name: 'Turn sound off' })).toBeVisible();
  });

  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 664],
    [768, 1024],
    [1024, 700],
    [1440, 813],
  ]) {
    test(`SON-1 · ${width} px : le bouton se touche au premier écran, sans rien couvrir, en Ciel et en Liste`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await arriverAvecUneEcoute(page);
      for (const vue of ['ciel', 'liste'] as const) {
        await choix(page)
          .getByRole('button', { name: vue === 'ciel' ? 'Ciel' : 'Liste' })
          .click();
        await attendreLaVue(page, vue);
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await expect(boutonDuSon(page)).toBeInViewport({ ratio: 1 });
        await boutonDuSon(page).click({ trial: true });

        const bouton = (await boutonDuSon(page).boundingBox())!;
        expect(Math.min(bouton.width, bouton.height)).toBeGreaterThanOrEqual(44);
        const voisins = await page
          .locator('.hero h1, .hero .kicker, .hero-cta .btn, .choix-de-la-vue')
          .or(atlas(page).getByRole('link'))
          .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect()));
        const couverts = voisins.filter(
          ({ x, y, width: largeur, height: hauteur }) =>
            largeur > 0 &&
            x < bouton.x + bouton.width &&
            bouton.x < x + largeur &&
            y < bouton.y + bouton.height &&
            bouton.y < y + hauteur,
        );
        expect(couverts, vue).toEqual([]);
      }
    });
  }
});
