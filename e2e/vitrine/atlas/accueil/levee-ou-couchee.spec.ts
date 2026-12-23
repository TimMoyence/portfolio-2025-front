import { expect, test, type Locator, type Page } from '@playwright/test';
import { baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { erreursDe } from '../../ouvrir';
import { JANVIER, JUILLET, atlas, ouvrirLeCiel } from './atlas';
import { accueilServi, ouvrirLeCielAnglais } from './site-servi';

const projet = (page: Page, nom: string): Locator =>
  atlas(page).getByRole('listitem').filter({ hasText: nom });

const exigerLaPhrase = async (page: Page, nom: string, phrase: string): Promise<void> => {
  const element = projet(page, nom);
  await element.getByRole('link').focus();
  await expect(element.locator('.atlas__phrase')).toBeVisible();
  await expect(element.locator('.atlas__phrase')).toHaveText(phrase);
  await expect(element.getByRole('link')).toHaveAccessibleDescription(phrase);
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('ACC-3 · l étoile et son lever sur Bordeaux', () => {
  test('ACC-3 · 15 juillet 2027 à 23 h : Véga et Arcturus levées, la phrase vient au focus et au survol', async ({
    page,
  }) => {
    const erreurs = erreursDe(page);
    await ouvrirLeCiel(page, { instant: JUILLET });
    const phrase = projet(page, 'Musaium').locator('.atlas__phrase');
    await expect(phrase).toBeHidden();

    await exigerLaPhrase(page, 'Musaium', 'Véga, levée sur Bordeaux');
    await exigerLaPhrase(page, 'Gestion de chais', 'Arcturus, levée sur Bordeaux');
    await expect(phrase).toBeHidden();
    await projet(page, 'Musaium').getByRole('link').hover();
    await expect(phrase).toBeVisible();
    expect(erreurs.filter((erreur) => /NG0?5\d\d/.test(erreur))).toEqual([]);
  });

  test('ACC-3 · 15 janvier 2027 à 22 h : Véga sous l horizon, et sa fiche s ouvre', async ({
    page,
  }) => {
    await ouvrirLeCiel(page, { instant: JANVIER });

    await exigerLaPhrase(page, 'Musaium', 'Véga, sous l’horizon de Bordeaux');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/projets\/musaium$/);
  });

  test.describe('navigateur réglé sur Tokyo', () => {
    test.use({ timezoneId: 'Asia/Tokyo' });

    test('ACC-3 · le même instant dit la même phrase', async ({ page }) => {
      await ouvrirLeCiel(page, { instant: JANVIER });

      expect(await page.evaluate(() => new Date().getTimezoneOffset())).toBe(-540);
      await exigerLaPhrase(page, 'Musaium', 'Véga, sous l’horizon de Bordeaux');
    });
  });

  test('ACC-3 · en anglais, au-dessus puis sous l horizon', async ({ page }) => {
    await ouvrirLeCielAnglais(page);
    await exigerLaPhrase(page, 'Musaium', 'Vega, above the Bordeaux horizon');

    await page.clock.setFixedTime(new Date(JANVIER));
    await page.reload();
    await expect(projet(page, 'Musaium').getByRole('link')).toBeVisible();
    await exigerLaPhrase(page, 'Musaium', 'Vega, below the Bordeaux horizon');
  });

  test('ACC-3 · le HTML servi porte l atlas et ne dit l état d aucune étoile', async ({
    request,
  }) => {
    const html = await accueilServi(request);

    expect(html).toMatch(/<nav[^>]*class="atlas/);
    expect(html).not.toMatch(/levée sur Bordeaux|sous l’horizon de Bordeaux/);
  });

  test.describe('sans JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('ACC-3 · les treize liens, aucune ligne d horizon', async ({ page }) => {
      exigerLaPorteSsr();
      await page.goto(`${baseSsr}/fr`);

      await expect(atlas(page).getByRole('link')).toHaveCount(13);
      await expect(page.locator('.atlas__horizon')).toBeHidden();
    });
  });

  test.describe('sans survol', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 664 } });

    test('ACC-3 · les treize phrases sont affichées sous les noms', async ({ page }) => {
      await ouvrirLeCiel(page);
      const phrases = atlas(page).locator('.atlas__phrase');

      await expect(phrases).toHaveCount(13);
      for (const phrase of await phrases.all()) {
        await expect(phrase).toBeVisible();
        await expect(phrase).toHaveText(/, (levée sur|sous l’horizon de) Bordeaux$/);
      }
    });
  });
});
