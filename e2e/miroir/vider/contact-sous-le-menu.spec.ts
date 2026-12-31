import { expect, type Page } from '@playwright/test';
import { test } from '../../taille-du-texte/navigateur-regle';
import { ETROIT, ouvrirALaTaille, sansContenu, TELEPHONE } from '../../vitrine/ouvrir';

const PAYSAGE = { width: 740, height: 360 };

const partCachee = (page: Page) =>
  page.evaluate(() => {
    const cible = document.activeElement!;
    const barre = document
      .querySelector('nav[aria-label="Navigation principale"]')!
      .getBoundingClientRect().bottom;
    const { top, bottom } = cible.getBoundingClientRect();
    const etiquette = cible.id ? document.querySelector(`label[for="${cible.id}"]`) : null;
    const haut = etiquette ? etiquette.getBoundingClientRect().top : top;
    return {
      nom: cible.id || cible.textContent!.trim(),
      dansLeFormulaire: cible.closest('main form') !== null,
      cache: bottom - haut > innerHeight - barre ? 0 : Math.max(0, Math.round(barre - haut)),
    };
  });

const ouvrirLeContact = async (
  page: Page,
  taille: { width: number; height: number },
): Promise<void> => {
  await sansContenu(page);
  await ouvrirALaTaille(page, '/contact', taille);
  await page.getByTestId('bandeau-cookies-compris').click();
};

const remonterLeFormulaire = async (
  page: Page,
  taille: { width: number; height: number },
): Promise<readonly { nom: string; cache: number }[]> => {
  await ouvrirLeContact(page, taille);
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.locator('footer a').first().focus();
  const vus: { nom: string; cache: number }[] = [];
  for (let pas = 0; pas < 40; pas++) {
    await page.keyboard.press('Shift+Tab');
    await page.evaluate(() => new Promise((suite) => requestAnimationFrame(suite)));
    const { nom, dansLeFormulaire, cache } = await partCachee(page);
    if (dansLeFormulaire) vus.push({ nom, cache });
    else if (vus.length > 0) break;
  }
  return vus;
};

test.describe('VID-4 · aucun champ du contact ne reste sous le menu', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const [taille, texte] of [
    [ETROIT, 16],
    [TELEPHONE, 16],
    [PAYSAGE, 16],
    [ETROIT, 24],
    [PAYSAGE, 24],
  ] as const) {
    test(`VID-4 · au clavier, ${taille.width} × ${taille.height}, texte à ${texte} px`, async ({
      enTexteDe,
    }) => {
      const vus = await enTexteDe(texte, (page) => remonterLeFormulaire(page, taille), {
        reducedMotion: 'reduce',
      });

      expect(vus.length).toBeGreaterThan(8);
      expect(vus.filter(({ cache }) => cache > 0)).toEqual([]);
    });
  }

  test('VID-4 · après un envoi refusé, l’e-mail fautif et son étiquette se voient', async ({
    page,
  }) => {
    await ouvrirLeContact(page, TELEPHONE);
    await page.locator('#besoin').selectOption({ index: 1 });
    await page.locator('#firstName').fill('Camille');
    await page.locator('#lastName').fill('Martin');
    await page.locator('#email').fill('camille');
    await page.locator('#message').fill('Un site pour mon atelier.');
    await page.locator('main form input[type="radio"]').first().check();
    await page.locator('main form input[name="terms"]').check();
    await page
      .locator('#email')
      .evaluate((champ) =>
        scrollBy({ top: champ.getBoundingClientRect().top - 20, behavior: 'instant' }),
      );
    await page
      .locator('main form')
      .evaluate((formulaire: HTMLFormElement) => formulaire.requestSubmit());

    await expect(page.locator('#email')).toBeFocused();
    await expect.poll(async () => (await partCachee(page)).cache).toBe(0);
  });
});
