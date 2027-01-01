import { expect, test, type Page } from '@playwright/test';
import { ORDINATEUR, ouvrirALaTaille, sansContenu, TELEPHONE } from '../../vitrine/ouvrir';
import { NUIT, servirLaSession } from '../../palette/nuit';
import { attendreLaScene, observerLaScene, ouvrirSurLaScene } from '../lieu/scene';

const TITRE = 'app-asili-hero h1';

const bandeDuMenu = async (page: Page): Promise<Buffer> => {
  const { width, height } = (await page.locator('.asili-nav__inner').boundingBox())!;
  return page.screenshot({ clip: { x: 0, y: 0, width, height: height * 0.8 } });
};

const passerSousLeMenu = async (page: Page, cible: string): Promise<void> => {
  await page
    .locator(cible)
    .first()
    .evaluate((element) => {
      const { top, height } = element.getBoundingClientRect();
      scrollTo({ top: scrollY + top + height / 2 - 34, behavior: 'instant' });
    });
  await page.evaluate(
    () => new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite))),
  );
};

const memeBandeSans = async (page: Page, cible: string): Promise<boolean> => {
  const avecLeTitre = await bandeDuMenu(page);
  await page.addStyleTag({ content: `${cible} { visibility: hidden !important; }` });
  return avecLeTitre.equals(await bandeDuMenu(page));
};

const ouvrirContactSousLeBandeau = async (page: Page): Promise<void> => {
  await page.setViewportSize(ORDINATEUR);
  await servirLaSession(page, false);
  await page.goto('/profil');
  await page.locator('.asili-nav a[href$="/contact"]').click();
  await page.locator(TITRE).waitFor();
  await page.getByTestId('adresse-a-verifier').waitFor();
};

test.describe('QA-3 · sous le bandeau d’adresse à vérifier', () => {
  test('QA-3 · le titre reste entier jusqu’au menu', async ({ page }) => {
    await ouvrirContactSousLeBandeau(page);
    await page
      .locator(TITRE)
      .evaluate((titre) =>
        scrollTo({ top: scrollY + titre.getBoundingClientRect().top - 110, behavior: 'instant' }),
      );
    const zone = { x: 0, y: 110, width: 700, height: 80 };
    const avecLeTitre = await page.screenshot({ clip: zone });
    await page.addStyleTag({ content: `${TITRE} { visibility: hidden !important; }` });

    expect(avecLeTitre.equals(await page.screenshot({ clip: zone }))).toBe(false);
  });

  test('QA-3 · sur l’eau, le menu prend un fond quand le bandeau ou le titre passe dessous', async ({
    page,
  }) => {
    await observerLaScene(page);
    await ouvrirContactSousLeBandeau(page);
    await attendreLaScene(page);
    const menu = page.locator('.asili-nav');
    await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await passerSousLeMenu(page, '[data-testid="adresse-a-verifier"]');
    await expect(menu).toHaveCSS('background-color', NUIT);
    await passerSousLeMenu(page, TITRE);

    await expect(menu).toHaveCSS('background-color', NUIT);
  });
});

test.describe('QA-3 · rien ne se lit à travers le menu', () => {
  for (const taille of [ORDINATEUR, TELEPHONE]) {
    for (const [chemin, cible] of [
      ['/contact', TITRE],
      ['/terms', '.tete-de-nuit h1'],
      ['/', '.projet h2'],
    ] as const) {
      test(`QA-3 · ${chemin} en ${taille.width} px, le titre passe derrière`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await sansContenu(page);
        await ouvrirALaTaille(page, chemin, taille);
        await passerSousLeMenu(page, cible);

        expect(await memeBandeSans(page, cible)).toBe(true);
      });
    }

    test(`QA-3 · en ${taille.width} px, le titre s’efface au bord d’un menu sans fond`, async ({
      page,
    }) => {
      await sansContenu(page);
      await ouvrirALaTaille(page, '/contact', taille);
      await page.addStyleTag({
        content: '.asili-nav { visibility: hidden !important; background: none !important; }',
      });
      await passerSousLeMenu(page, TITRE);

      expect(await memeBandeSans(page, TITRE)).toBe(true);
    });

    test(`QA-3 · en ${taille.width} px sur l’eau, le menu n’assombrit pas le papier qui arrive dessous`, async ({
      page,
    }) => {
      await page.setViewportSize(taille);
      await ouvrirSurLaScene(page, '/contact');
      const menu = page.locator('.asili-nav');
      const bas = (await menu.boundingBox())!.height;
      await page.locator('app-asili-hero').evaluate((tete, bas) => {
        scrollTo({
          top: scrollY + tete.getBoundingClientRect().bottom - bas - 2,
          behavior: 'instant',
        });
      }, bas);
      await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      const sousLeMenu = { x: 0, y: bas + 4, width: taille.width, height: 30 };
      const avecLeMenu = await page.screenshot({ clip: sousLeMenu });
      await menu.evaluate((element) => element.style.setProperty('visibility', 'hidden'));

      expect(avecLeMenu.equals(await page.screenshot({ clip: sousLeMenu }))).toBe(true);
    });

    test(`QA-3 · en ${taille.width} px sur l’eau, animations réduites, le menu prend un fond`, async ({
      page,
    }) => {
      const menu = page.locator('.asili-nav');
      await page.setViewportSize(taille);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await ouvrirSurLaScene(page, '/contact');
      await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await passerSousLeMenu(page, TITRE);

      await expect(menu).toHaveCSS('background-color', NUIT);
    });
  }
});
