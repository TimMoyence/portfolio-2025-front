import { expect, test, type Page } from '@playwright/test';
import { debordement } from '../../ouvrir';
import {
  LE_VOILIER,
  arriver,
  creer,
  fenetre,
  lanceur,
  ouvrirLaFenetre,
  recevoirLeVoilier,
  relier,
  titreDuDessin,
} from './visiteur';

const JOUR = '2026-12-24T14:00:00+01:00';

const placee = (page: Page) => page.locator('main figure').filter({ hasText: 'Le Voilier' });

test.describe('MIE-4 · la constellation du visiteur prend place dans le ciel', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(JOUR);
  });

  test('MIE-4 · créée puis placée : dessin, nom et date sur l accueil, focus rendu', async ({
    page,
  }) => {
    await ouvrirLaFenetre(page);
    await creer(page, [3, 7, 12, 21], 'Le Voilier');
    await expect(titreDuDessin(page, 'Le Voilier')).toBeVisible();
    await expect(fenetre(page)).toContainText('Tracée le 24 décembre 2026');
    await fenetre(page).getByRole('button', { name: 'La placer dans le ciel' }).click();

    await expect(placee(page)).toBeVisible();
    await expect(placee(page)).toContainText('Tracée le 24 décembre 2026');
    await expect(placee(page).locator('circle')).toHaveCount(4);
    await expect(lanceur(page)).toBeFocused();
  });

  for (const [mouvement, animee] of [
    ['no-preference', true],
    ['reduce', false],
  ] as const) {
    test(`MIE-4 · mouvement ${mouvement} : elle ${animee ? 'vole vers' : 'apparaît à'} sa place`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: mouvement });
      await ouvrirLaFenetre(page);
      await creer(page, [3, 7, 12, 21], 'Le Voilier');
      await page.keyboard.press('Escape');
      await expect(placee(page)).toBeAttached();

      expect(await placee(page).evaluate((figure) => figure.getAnimations().length > 0)).toBe(
        animee,
      );
    });
  }

  test('MIE-4 · un dessin abandonné ou reçu ne prend pas place', async ({ page }) => {
    await ouvrirLaFenetre(page);
    await relier(page, [3, 7, 12]);
    await page.keyboard.press('Escape');
    await expect(fenetre(page)).toHaveCount(0);
    await expect(page.locator('main figure figcaption', { hasText: 'Tracée le' })).toHaveCount(0);

    await recevoirLeVoilier(page);
    await expect(fenetre(page)).not.toContainText('Tracée le');
    await page.keyboard.press('Escape');
    await expect(fenetre(page)).toHaveCount(0);
    await expect(placee(page)).toHaveCount(0);
  });

  for (const [cas, fragment, reducedMotion] of [
    ['reçu', LE_VOILIER, 'no-preference'],
    ['reçu, mouvement réduit', LE_VOILIER, 'reduce'],
    ['abîmé', '#constellation=1.0', 'reduce'],
  ] as const) {
    test(`MIE-4 · partie d un lien ${cas} : la création placée est à l écran, focus rendu`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 664 });
      await page.emulateMedia({ reducedMotion });
      await arriver(page, fragment);
      await fenetre(page).getByRole('button', { name: 'Dessiner la mienne' }).click();
      await creer(page, [3, 7, 12, 21], 'Le Voilier');
      await fenetre(page).getByRole('button', { name: 'La placer dans le ciel' }).click();

      await expect(lanceur(page)).toBeFocused();
      await expect(placee(page)).toBeInViewport({ ratio: 1 });
    });
  }

  test('MIE-4 · la dernière création placée reste, un essai abandonné ne l efface pas', async ({
    page,
  }) => {
    await ouvrirLaFenetre(page);
    for (const nom of ['Nord', 'Le Voilier']) {
      await creer(page, [3, 7, 12, 21], nom);
      await page.keyboard.press('Escape');
      await expect(page.locator('main figure').filter({ hasText: nom })).toBeAttached();
      await lanceur(page).click();
    }
    await relier(page, [3, 7]);
    await page.keyboard.press('Escape');

    await expect(placee(page)).toContainText('Tracée le 24 décembre 2026');
    await expect(page.locator('main figure').filter({ hasText: 'Nord' })).toHaveCount(0);
  });

  test('MIE-4 · un lien collé pendant une création la remplace, et rien n est placé', async ({
    page,
  }) => {
    await ouvrirLaFenetre(page);
    await creer(page, [3, 7, 12, 21], 'Nord');
    await page.evaluate((fragment) => {
      location.hash = fragment;
    }, LE_VOILIER);
    await expect(titreDuDessin(page, 'Le Voilier')).toBeVisible();
    await page.keyboard.press('Escape');

    await expect(page.getByText('Et si la prochaine portait votre nom')).toBeVisible();
    await expect(page.locator('main figure').filter({ hasText: 'Tracée le' })).toHaveCount(0);
  });

  for (const width of [320, 1440]) {
    test(`MIE-4 · ${width} px : la place ne déborde pas, même avec un nom de 40 lettres`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 740 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await ouvrirLaFenetre(page);
      await creer(page, [0, 39, 7], 'M'.repeat(40));
      await page.keyboard.press('Escape');
      await expect(page.locator('main figure figcaption').first()).toBeVisible();

      expect(await debordement(page)).toBeLessThanOrEqual(0);
    });
  }
});
