import { expect, type Page } from '@playwright/test';
import { test } from '../../taille-du-texte/navigateur-regle';
import { sansContenu } from '../../vitrine/ouvrir';
import { attendreLaScene, laisserPasser, observerLaScene, positions } from '../lieu/scene';

const ouvrirLAccueil = async (page: Page): Promise<void> => {
  await sansContenu(page);
  await observerLaScene(page);
  await page.goto('/');
};

const basDuTitre = async (page: Page, width: number, height: number): Promise<number> => {
  await laisserPasser(page, 600);
  const recul = Number((await positions(page)).at(-1)?.split(' ')[1]);
  return height * (width / height < 0.85 ? 0.515 : 0.554 + 2 / recul);
};

const ecrireSonNom = async (page: Page): Promise<void> => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ouvrirLAccueil(page);
  await attendreLaScene(page);
  await page.locator('#nom-sur-l-eau').focus();
  await page.setViewportSize({ width: 390, height: 430 });
  await laisserPasser(page, 300);
};

test.describe('TXT-3 · avec une carte graphique, l’introduction ne passe jamais sur le titre', () => {
  for (const [width, height] of [
    [360, 640],
    [375, 667],
    [390, 844],
    [1000, 650],
    [1024, 768],
    [1366, 650],
    [1440, 720],
    [1440, 853],
  ]) {
    test(`TXT-3 · texte normal, ${width} × ${height} : la scène, titre et bouton dégagés`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await ouvrirLAccueil(page);
      await attendreLaScene(page);
      const titre = await basDuTitre(page, width, height);
      const haut = async (cible: string): Promise<number> =>
        (await page.locator(cible).first().boundingBox())?.y ?? -1;
      const lien = await page.locator('.ouverture .lien').first().boundingBox();

      expect(await haut('.ouverture .dit p')).toBeGreaterThanOrEqual(titre);
      expect((lien?.y ?? Infinity) + (lien?.height ?? 0)).toBeLessThanOrEqual(
        await haut('.cookie-banner'),
      );
    });
  }

  for (const [taille, width, height] of [
    [16, 320, 568],
    [16, 360, 560],
    [16, 360, 602],
    [16, 667, 375],
    [16, 740, 360],
    [16, 844, 390],
    [16, 932, 430],
    [16, 1280, 585],
    [20, 360, 800],
    [20, 390, 800],
    [24, 430, 800],
    [32, 390, 844],
  ] as const) {
    test(`TXT-3 · texte à ${taille} px, ${width} × ${height} : la page à plat, dans l’ordre`, async ({
      enTexteDe,
    }) => {
      const lu = await enTexteDe(
        taille,
        async (page) => {
          await ouvrirLAccueil(page);
          const lieu = page.locator('app-lieu');
          await expect(lieu).toHaveAttribute('data-scene', /prete|plate/, { timeout: 30_000 });
          const [titre, lien, texte] = await Promise.all(
            ['.titre', '.lien', '.dit p'].map((cible) =>
              page.locator(`.ouverture ${cible}`).first().boundingBox(),
            ),
          );
          return {
            etat: await lieu.getAttribute('data-scene'),
            lienDessous: (lien?.y ?? 0) >= (titre?.y ?? 0) + (titre?.height ?? 0) - 1,
            sousLeBandeau: await page
              .locator('.cookie-banner')
              .boundingBox()
              .then((bande) => (lien?.y ?? 0) + (lien?.height ?? 0) > (bande?.y ?? 0)),
            texteDessous: (texte?.y ?? 0) >= (lien?.y ?? 0) + (lien?.height ?? 0) - 1,
          };
        },
        { viewport: { width, height } },
      );

      expect(lu).toEqual({
        etat: 'plate',
        lienDessous: true,
        sousLeBandeau: false,
        texteDessous: true,
      });
    });
  }

  test('TXT-3 · le clavier du téléphone ouvert pour écrire son nom garde la scène', async ({
    page,
  }) => {
    await ecrireSonNom(page);

    await expect(page.locator('app-lieu')).toHaveAttribute('data-scene', 'prete');
  });

  test('TXT-3 · téléphone tourné pendant la saisie : la page passe à plat', async ({ page }) => {
    await ecrireSonNom(page);
    await page.setViewportSize({ width: 844, height: 180 });

    await expect(page.locator('app-lieu')).toHaveAttribute('data-scene', 'plate');
  });

  test('TXT-3 · fenêtre réduite en gros texte : la scène laisse la page à plat', async ({
    enTexteDe,
  }) => {
    await enTexteDe(
      24,
      async (page) => {
        await ouvrirLAccueil(page);
        await attendreLaScene(page);
        await page.setViewportSize({ width: 390, height: 844 });

        await expect(page.locator('app-lieu')).toHaveAttribute('data-scene', 'plate');
      },
      { viewport: { width: 1100, height: 1000 } },
    );
  });
});
