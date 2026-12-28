import { expect, type Page } from '@playwright/test';
import { test } from '../../../taille-du-texte/navigateur-regle';
import {
  ORDINATEUR,
  TELEPHONE,
  cielAuBord,
  debordement,
  ouvrir,
  ouvrirALaTaille,
  sansAnimationNiContenu,
  sansContenu,
} from '../../ouvrir';
import { atlas, choix, ouvrirLeCiel } from '../accueil/atlas';
import { dessinerLeVoilier } from '../visiteur/visiteur';

sansAnimationNiContenu();

const defiler = async (page: Page, top: number): Promise<void> => {
  await page.evaluate((haut) => scrollTo({ top: haut, behavior: 'instant' }), top);
  await expect(page.locator('nav.asili-nav.scrolled')).toHaveCount(top > 0 ? 1 : 0);
};

const ecartAuMenu = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const [son, menu] = ['app-bouton-du-son button', 'button.asili-burger'].map((selecteur) => {
      const { top, height } = document.querySelector(selecteur)!.getBoundingClientRect();
      return top + height / 2;
    });
    return Math.abs(son - menu);
  });

test.describe('JQ-1 · le bouton de son suit la barre qui se resserre', () => {
  for (const taille of [TELEPHONE, { width: 768, height: 1024 }]) {
    for (const defilement of [0, 900]) {
      for (const texte of [16, 24] as const) {
        test(`JQ-1 · texte à ${texte} px, ${taille.width} px, défilé de ${defilement} : centré sur le bouton du menu`, async ({
          enTexteDe,
        }) => {
          await enTexteDe(
            texte,
            async (page) => {
              await sansContenu(page);
              await ouvrirALaTaille(page, '/', taille);
              await defiler(page, defilement);

              await expect.poll(() => ecartAuMenu(page)).toBeLessThanOrEqual(1);
              expect(await debordement(page)).toBeLessThanOrEqual(0);
            },
            { reducedMotion: 'reduce' },
          );
        });
      }
    }
  }
});

test.describe('JQ-2 · le métier de chaque projet se lit sans survol', () => {
  test.describe('au doigt', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: TELEPHONE });

    test('JQ-2 · le ciel nomme le métier sous chaque projet', async ({ page }) => {
      await ouvrirLeCiel(page);
      const metiers = atlas(page).locator('.atlas__metier');

      await expect(metiers).toHaveCount(13);
      for (const metier of await metiers.all()) {
        await expect(metier).toBeVisible();
        await expect(metier).toHaveText(/\p{L}{3}/u);
      }
      await expect(
        atlas(page).getByRole('listitem').filter({ hasText: 'AtlanticBike' }),
      ).toContainText('Location de vélos');
    });

    for (const width of [320, 390]) {
      test(`JQ-2 · ${width} px : aucun mot n est coupé en deux`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await ouvrirLeCiel(page);
        const mots = await atlas(page)
          .locator('.atlas__nom, .atlas__metier')
          .evaluateAll((textes) =>
            textes.flatMap(({ firstChild }) =>
              [...firstChild!.textContent!.matchAll(/\p{L}+/gu)].map(({ 0: mot, index }) => {
                const etendue = document.createRange();
                etendue.setStart(firstChild!, index);
                etendue.setEnd(firstChild!, index + mot.length);
                return { mot, lignes: etendue.getClientRects().length };
              }),
            ),
          );

        expect(mots.length).toBeGreaterThan(26);
        expect(mots.filter(({ lignes }) => lignes > 1)).toEqual([]);
      });
    }
  });

  test('JQ-2 · la vue en liste aussi', async ({ page }) => {
    await ouvrirLeCiel(page);
    await expect(atlas(page).locator('.atlas__metier').first()).toBeHidden();
    await choix(page).getByRole('button', { name: 'Liste' }).click();

    await expect(atlas(page).locator('.atlas__metier').first()).toBeVisible();
  });
});

test.describe('JQ-3 · la couleur du ciel avance aussi sur les pages intérieures', () => {
  for (const chemin of ['/offer', '/presentation']) {
    for (const taille of [ORDINATEUR, TELEPHONE]) {
      test(`JQ-3 · ${chemin}, ${taille.width} px : la nuit en tête, le crépuscule aux questions`, async ({
        page,
      }) => {
        await ouvrirALaTaille(page, chemin, taille);
        const [, , nuit] = await cielAuBord(page, 420);
        await page.locator('app-asili-faq').evaluate((faq) => {
          scrollTo({ top: faq.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' });
        });
        const [, , crepuscule] = await cielAuBord(page, 420);

        expect(nuit).toBeLessThan(45);
        expect(crepuscule).toBeGreaterThan(nuit + 25);
      });
    }
  }
});

test.describe('JQ-4 · le parcours est une constellation', () => {
  test('JQ-4 · sur ordinateur : quatre étoiles reliées, de la plus ancienne à la plus récente, sur toute la largeur', async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/presentation', ORDINATEUR);
    const jalons = await page.locator('.timeline .tl-item').evaluateAll((etapes) =>
      etapes.map((etape) => {
        const { left, top } = etape.getBoundingClientRect();
        return {
          left,
          top,
          annee: etape.querySelector('.tl-year')!.textContent!.trim().slice(0, 4),
        };
      }),
    );

    expect(jalons.map(({ annee }) => annee)).toEqual(['2017', '2023', '2025', '2026']);
    expect(new Set(jalons.map(({ top }) => Math.round(top))).size).toBe(4);
    expect(jalons[3].top).toBe(Math.min(...jalons.map(({ top }) => top)));
    expect(jalons[3].left).toBeGreaterThan(ORDINATEUR.width * 0.6);
    await expect(page.locator('.timeline-traits')).toBeVisible();
  });

  test('JQ-4 · au téléphone : une colonne, sans trait ni débordement', async ({ page }) => {
    await ouvrirALaTaille(page, '/presentation', TELEPHONE);

    await expect(page.locator('.timeline-traits')).toBeHidden();
    expect(await debordement(page)).toBeLessThanOrEqual(0);
  });
});

test('JQ-5 · à propos : les trois terrains sont des lignes pleine largeur, sans carte ni icône', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/presentation', ORDINATEUR);
  const terrains = await page.locator('.skill').evaluateAll((lignes) =>
    lignes.map((ligne) => {
      const { width } = ligne.getBoundingClientRect();
      return { width, icones: ligne.querySelectorAll('svg').length };
    }),
  );

  expect(terrains).toHaveLength(3);
  expect(Math.min(...terrains.map(({ width }) => width))).toBeGreaterThan(1000);
  expect(terrains.every(({ icones }) => icones === 0)).toBe(true);
});

test('JQ-6 · une fois la constellation placée, le bouton propose d en dessiner une autre', async ({
  page,
}) => {
  await dessinerLeVoilier(page);
  await page.keyboard.press('Escape');

  await expect(
    page.locator('main').getByRole('button', { name: 'En faire une autre' }),
  ).toBeVisible();
  await expect(
    page.locator('main .gestes').getByRole('button', { name: 'Dessiner la mienne' }),
  ).toHaveCount(0);
});

test('JQ-7 · diagnostic : chaque étape dit ce qui s y passe', async ({ page }) => {
  await ouvrir(page, '/growth-audit');
  const phrases = await page
    .getByTestId('etapes-du-diagnostic')
    .locator('[data-phrase]')
    .allTextContents();

  expect(phrases).toHaveLength(3);
  expect(phrases.every((phrase) => phrase.trim().length > 30)).toBe(true);
});
