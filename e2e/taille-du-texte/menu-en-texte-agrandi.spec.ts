import { expect, type Page } from '@playwright/test';
import { attendreAngular, ouvrir, ouvrirLeTiroir, sansContenu } from '../vitrine/ouvrir';
import { test } from './navigateur-regle';

const HAUTEUR = 800;

const ouvrirEn = async (page: Page, largeur: number): Promise<void> => {
  await page.setViewportSize({ width: largeur, height: HAUTEUR });
  await sansContenu(page);
  await ouvrir(page, '/');
  await attendreAngular(page);
  await page.evaluate(() => document.fonts.ready);
};

const menuDe = (page: Page) =>
  page.evaluate(() => {
    const boites = [...document.querySelectorAll('.asili-nav__inner .asili-nav__links > *')]
      .filter((element) => element.checkVisibility({ visibilityProperty: true }))
      .map((element) => element.getBoundingClientRect());
    return {
      rangees: new Set(boites.map(({ top, height }) => Math.round(top + height / 2))).size,
      dansLEcran: boites.every(({ right }) => right <= innerWidth),
      tiroir: document.querySelector('.asili-burger')?.getClientRects().length === 1,
    };
  });

const MENU_LARGE = { rangees: 1, dansLEcran: true, tiroir: false };
const MENU_EN_TIROIR = { rangees: 0, dansLEcran: true, tiroir: true };

const CAS = [
  { taille: 16, largeur: 1023, attendu: MENU_EN_TIROIR },
  { taille: 16, largeur: 1024, attendu: MENU_LARGE },
  { taille: 16, largeur: 1279, attendu: MENU_LARGE },
  { taille: 16, largeur: 1280, attendu: MENU_LARGE },
  { taille: 20, largeur: 1024, attendu: MENU_EN_TIROIR },
  { taille: 20, largeur: 1200, attendu: MENU_EN_TIROIR },
  { taille: 20, largeur: 1280, attendu: MENU_LARGE },
  { taille: 20, largeur: 1440, attendu: MENU_LARGE },
  { taille: 20, largeur: 1600, attendu: MENU_LARGE },
] as const;

test.describe('REM-2 · le menu reste dans l écran', () => {
  test('REM-2 · le navigateur est vraiment réglé à 20 px', async ({ enTexteDe }) => {
    const seuil = await enTexteDe(20, async (page) => {
      await ouvrirEn(page, 1200);
      return page.evaluate(() => [
        matchMedia('(min-width: 60rem)').matches,
        matchMedia('(min-width: 64rem)').matches,
      ]);
    });

    expect(seuil).toEqual([true, false]);
  });

  for (const { taille, largeur, attendu } of CAS) {
    test(`REM-2 · navigateur à ${taille} px, ${largeur} px de large`, async ({ enTexteDe }) => {
      const menu = await enTexteDe(taille, async (page) => {
        await ouvrirEn(page, largeur);
        return menuDe(page);
      });

      expect(menu).toEqual(attendu);
    });
  }

  for (const largeur of [1024, 1200]) {
    test(`REM-2 · navigateur à 20 px, ${largeur} px de large : le tiroir s ouvre`, async ({
      enTexteDe,
    }) => {
      const tiroirs = await enTexteDe(20, async (page) => {
        await ouvrirEn(page, largeur);
        await ouvrirLeTiroir(page);
        return page.locator('.asili-nav.ouvert').count();
      });

      expect(tiroirs).toBe(1);
    });
  }

  test('REM-2 · navigateur à 20 px, tiroir ouvert puis fenêtre élargie : le menu revient sur une ligne', async ({
    enTexteDe,
  }) => {
    await enTexteDe(20, async (page) => {
      await ouvrirEn(page, 1200);
      await ouvrirLeTiroir(page);

      await page.setViewportSize({ width: 1300, height: HAUTEUR });

      await expect(page.locator('.asili-nav.ouvert')).toHaveCount(0);
      expect(await menuDe(page)).toEqual(MENU_LARGE);
    });
  });
});
