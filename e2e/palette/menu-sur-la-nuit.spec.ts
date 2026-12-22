import { expect, type Locator, type Page } from '@playwright/test';
import { alphaDe, poserSur, rapportDeContraste } from '../../src/testing/rendu/contraste';
import { contrastesInsuffisants } from '../../src/testing/texte/contrastes-insuffisants';
import { test } from '../taille-du-texte/navigateur-regle';
import { attendreAngular, ouvrir, ouvrirLeTiroirDeplie, sansContenu } from '../vitrine/ouvrir';
import { BLANC_FROID } from './blanc-froid';
import { NUIT, basDuMenu, defilerA, revenirAlAccueil, servirLaSession } from './nuit';

const LIENS = '.asili-nav__links a.asili-nav__link';
const BURGER = '.asili-nav button.asili-burger';
const TEXTES_DU_MENU = [
  LIENS,
  '.asili-nav__links .asili-nav__trigger',
  '.asili-nav .asili-logo__name',
  '.asili-nav .asili-lang__switch',
  '.asili-nav .asili-avatar--login',
] as const;

const menu = (page: Page) => page.locator('nav.asili-nav');

const couleurDe = (page: Page, selecteur: string): Promise<string> =>
  page
    .locator(selecteur)
    .first()
    .evaluate((element) => getComputedStyle(element).color);

const exigerLisibleSur = async (
  page: Page,
  fond: string,
  selecteurs: readonly string[] = TEXTES_DU_MENU,
): Promise<void> => {
  for (const selecteur of selecteurs) {
    await expect
      .poll(async () => rapportDeContraste(await couleurDe(page, selecteur), fond), {
        message: `${selecteur} sur ${fond}`,
      })
      .toBeGreaterThanOrEqual(4.5);
  }
};

const fondDuMenu = (page: Page): Promise<string> =>
  menu(page).evaluate((element) => {
    const toile = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (toile === null) return '';
    toile.fillStyle = getComputedStyle(element).backgroundColor;
    toile.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = toile.getImageData(0, 0, 1, 1).data;
    return `rgba(${r}, ${g}, ${b}, ${a / 255})`;
  });

const FONCE_SUR_CLAIR = { fond: BLANC_FROID, faibles: [] };

const lirePanneau = async (panneau: Locator) => ({
  fond: await panneau.evaluate((element) => getComputedStyle(element).backgroundColor),
  faibles: await panneau.evaluate(contrastesInsuffisants),
});

const lireLeTiroirOuvertSurLaNuit = async (page: Page) => {
  await exigerLisibleSur(page, NUIT, ['.asili-nav .asili-logo__name', BURGER]);
  await ouvrirLeTiroirDeplie(page);
  return lirePanneau(page.locator('.asili-drawer'));
};

const textesFaibles = (page: Page): Promise<readonly string[]> =>
  menu(page).evaluate(contrastesInsuffisants);

const exigerTransparent = (page: Page) =>
  expect.poll(async () => alphaDe(await fondDuMenu(page))).toBe(0);

const exigerUnFondProcheDe = async (page: Page, couleur: string): Promise<void> => {
  await expect.poll(async () => alphaDe(await fondDuMenu(page))).toBeGreaterThan(0.8);
  const fond = await fondDuMenu(page);
  expect(alphaDe(fond)).toBeLessThan(1);
  expect(rapportDeContraste(poserSur(fond, couleur), couleur)).toBeLessThan(1.05);
};

const ouvrirEnHaut = async (page: Page, chemin: string): Promise<void> => {
  await sansContenu(page);
  await ouvrir(page, chemin);
  await attendreAngular(page);
};

const basDeLaTete = (page: Page): Promise<number> =>
  page
    .locator('.hero')
    .evaluate((tete) => Math.round(tete.getBoundingClientRect().bottom + scrollY));

const passerLaTete = async (page: Page): Promise<void> =>
  defilerA(page, (await basDeLaTete(page)) + 40);

const allerParLeLien = (page: Page, chemin: string): Promise<void> =>
  page
    .locator(`a[href$="${chemin}"]`)
    .last()
    .evaluate((lien) => (lien as HTMLAnchorElement).click());

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 720 } });

test.describe('TET-2 · le menu est clair sur la nuit, foncé sur blanc froid', () => {
  test('TET-2 · / en haut : textes clairs, menu transparent jusqu à 50 px, posé sur la nuit à 51 et 300 px', async ({
    page,
  }) => {
    await ouvrirEnHaut(page, '/');
    await exigerLisibleSur(page, NUIT);
    await exigerTransparent(page);
    expect(await textesFaibles(page)).toEqual([]);

    await defilerA(page, 50);
    await exigerTransparent(page);

    for (const y of [51, 300]) {
      await defilerA(page, y);
      await exigerUnFondProcheDe(page, NUIT);
      await exigerLisibleSur(page, NUIT);
      expect(await textesFaibles(page), `${y} px`).toEqual([]);
    }
  });

  test('TET-2 · / au bord de la tête : clair un pixel avant le bas du menu, foncé à égalité', async ({
    page,
  }) => {
    await ouvrirEnHaut(page, '/');
    await defilerA(page, 300);
    const egalite = (await basDeLaTete(page)) - (await basDuMenu(page));
    expect(egalite).toBeGreaterThan(300);

    await defilerA(page, Math.floor(egalite) - 1);
    await exigerLisibleSur(page, NUIT);

    await defilerA(page, Math.ceil(egalite));
    await exigerLisibleSur(page, BLANC_FROID);
    await exigerUnFondProcheDe(page, BLANC_FROID);
  });

  test('TET-2 · / après la tête : foncé sur blanc froid ; rechargée, le menu suit l endroit où elle se rouvre', async ({
    page,
  }) => {
    await ouvrirEnHaut(page, '/');
    await passerLaTete(page);
    await exigerLisibleSur(page, BLANC_FROID);
    await exigerUnFondProcheDe(page, BLANC_FROID);

    await page.reload();
    await attendreAngular(page);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await exigerLisibleSur(page, NUIT);
    expect(await textesFaibles(page)).toEqual([]);
  });

  test('TET-2 · / ouverte sur une section après la tête : foncé sans défiler', async ({ page }) => {
    await ouvrirEnHaut(page, '/#guide-titre');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);

    await exigerLisibleSur(page, BLANC_FROID);
    await exigerUnFondProcheDe(page, BLANC_FROID);
    expect(await textesFaibles(page)).toEqual([]);
  });

  test('TET-2 · la navigation relit l état : /terms foncé, retour en haut de / clair', async ({
    page,
  }) => {
    await ouvrirEnHaut(page, '/');
    await allerParLeLien(page, '/terms');
    await expect(page).toHaveURL(/\/terms$/);
    await exigerLisibleSur(page, BLANC_FROID);

    await page.goBack();
    await expect(page.locator('.hero')).toBeVisible();
    await defilerA(page, 0);
    await exigerLisibleSur(page, NUIT);
  });

  test('TET-2 · un redimensionnement qui fait passer la tête relit l état', async ({ page }) => {
    await ouvrirEnHaut(page, '/');
    await page.setViewportSize({ width: 1280, height: 1400 });
    await defilerA(page, 1000);
    expect((await basDeLaTete(page)) - 1000).toBeGreaterThan(await basDuMenu(page));
    await exigerLisibleSur(page, NUIT);

    await page.setViewportSize({ width: 1280, height: 720 });
    await exigerLisibleSur(page, BLANC_FROID);
  });

  test('TET-2 · /terms en haut : jamais de lien clair', async ({ page }) => {
    await ouvrirEnHaut(page, '/terms');

    await exigerLisibleSur(page, BLANC_FROID);
    expect(await textesFaibles(page)).toEqual([]);
  });

  test('TET-2 · /offer en haut : le lien actif, le survol et le focus se lisent sur la nuit', async ({
    page,
  }) => {
    await ouvrirEnHaut(page, '/offer');
    await exigerLisibleSur(page, NUIT, [`${LIENS}.active`]);

    for (const selecteur of [LIENS, '.asili-nav__links .asili-nav__trigger']) {
      await page.locator(selecteur).last().hover();
      expect(await textesFaibles(page), selecteur).toEqual([]);
    }
    await page.mouse.move(640, 600);
    await page.keyboard.press('Tab');
    for (let rang = 0; rang < 9; rang++) {
      await page.keyboard.press('Tab');
      expect(await textesFaibles(page), `focus ${rang}`).toEqual([]);
    }
  });

  test('TET-2 · menu Formation ouvert sur la nuit : le panneau reste foncé sur clair', async ({
    page,
  }) => {
    await ouvrirEnHaut(page, '/');
    await page.locator('.asili-nav__links .asili-nav__trigger').focus();
    await page.keyboard.press('Enter');
    const panneau = page.locator('.asili-nav__links .asili-dropdown');
    await expect(panneau).toHaveCSS('opacity', '1');

    await exigerLisibleSur(page, NUIT);
    expect(await lirePanneau(panneau)).toEqual(FONCE_SUR_CLAIR);
  });

  test('TET-2 · menu du compte ouvert sur la nuit : le panneau reste foncé sur clair', async ({
    page,
  }) => {
    await servirLaSession(page, true);
    await ouvrir(page, '/profil');
    await revenirAlAccueil(page);
    await page.locator('.asili-nav__links button.asili-avatar').click();
    const panneau = page.locator('.asili-dropdown--user');
    await expect(panneau).toBeVisible();

    await exigerLisibleSur(page, NUIT, [LIENS]);
    expect(await lirePanneau(panneau)).toEqual(FONCE_SUR_CLAIR);
  });

  test('TET-2 · / à 375 px : marque et bouton du tiroir clairs, tiroir foncé sur clair', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await ouvrirEnHaut(page, '/');
    expect(await lireLeTiroirOuvertSurLaNuit(page)).toEqual(FONCE_SUR_CLAIR);
  });

  test('TET-2 · navigateur réglé à 20 px, 1200 px de large : marque, bouton et tiroir se lisent', async ({
    enTexteDe,
  }) => {
    await enTexteDe(20, async (page) => {
      await page.setViewportSize({ width: 1200, height: 800 });
      await ouvrirEnHaut(page, '/');
      expect(await lireLeTiroirOuvertSurLaNuit(page)).toEqual(FONCE_SUR_CLAIR);
    });
  });
});
