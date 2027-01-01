import { expect, test, type Page } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';
import { ouvrirSurLaScene } from './scene';

const ARRETS = [
  'Autant l’une que l’autre',
  'La seconde',
  'La première',
  'Découvrir le projet Musaium',
  'Découvrir le projet Gestion de chais',
  'Découvrir le projet Maria Naumenko',
  'Découvrir le projet AtlanticBike',
  'Parler de mon site',
];

const cible = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    const { left, top, width, height } = element.getBoundingClientRect();
    const dessus = document.elementFromPoint(left + width / 2, top + height / 2);
    const texte = element.closest('.fixe');
    return {
      nom: element.textContent?.replace(/\s+/g, ' ').trim(),
      opacite: texte ? Number(getComputedStyle(texte).opacity) : null,
      aDecouvert: dessus !== null && element.contains(dessus),
    };
  });

const avecOptionEnfoncee = (page: Page) =>
  page.addInitScript(() => {
    for (const type of ['keydown', 'keyup']) {
      addEventListener(
        type,
        (frappe) => Object.defineProperty(frappe, 'altKey', { get: () => true }),
        { capture: true },
      );
    }
  });

test.describe('ACC-5 · au clavier, chaque arrêt du récit se voit', () => {
  test.slow();

  const ouvrirLeRecit = async (page: Page): Promise<void> => {
    await ouvrirSurLaScene(page, '/');
    await page.getByTestId('bandeau-cookies-compris').click();
  };

  for (const { fenetre, touche, option } of [
    { fenetre: ORDINATEUR, touche: 'Tab', option: false },
    { fenetre: TELEPHONE, touche: 'Tab', option: false },
    { fenetre: ORDINATEUR, touche: 'Tab', option: true },
  ]) {
    test(`ACC-5 · avec ${option ? 'Option+' : ''}${touche}, à ${fenetre.width} px`, async ({
      page,
    }) => {
      if (option) await avecOptionEnfoncee(page);
      await page.setViewportSize(fenetre);
      await ouvrirLeRecit(page);
      await page
        .locator('app-liste-de-projets a')
        .first()
        .evaluate((lien: HTMLElement) => {
          lien.scrollIntoView({ block: 'center', behavior: 'instant' });
          lien.focus({ preventScroll: true });
        });

      for (const nom of ARRETS) {
        await page.keyboard.press(`Shift+${touche}`);
        await expect
          .poll(() => cible(page), { message: nom })
          .toEqual({ nom, opacite: 1, aDecouvert: true });
      }
      for (const nom of [...ARRETS].reverse().slice(1)) {
        await page.keyboard.press(touche);
        await expect
          .poll(() => cible(page), { message: `en descendant, ${nom}` })
          .toEqual({ nom, opacite: 1, aDecouvert: true });
      }
      expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BUTTON');
    });
  }

  test('ACC-5 · la fenêtre reprise rend la page où elle était', async ({ page }) => {
    await page.setViewportSize(ORDINATEUR);
    await ouvrirLeRecit(page);
    const champ = page.locator('#nom-sur-l-eau');
    await champ.focus();
    await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' }));
    await champ.evaluate((element) =>
      element.dispatchEvent(new FocusEvent('focusin', { bubbles: true })),
    );

    expect(await page.evaluate(() => scrollY)).toBe(3000);
  });

  test('ACC-5 · une fenêtre quittée touche enfoncée ne déplace rien au retour', async ({
    page,
  }) => {
    await page.setViewportSize(ORDINATEUR);
    await ouvrirLeRecit(page);
    await page.locator('#nom-sur-l-eau').focus();
    await page.keyboard.down('Alt');
    await page.evaluate(() => {
      dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', altKey: true }));
      dispatchEvent(new Event('blur'));
      scrollTo({ top: 3000, behavior: 'instant' });
      document.activeElement?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });

    expect(await page.evaluate(() => scrollY)).toBe(3000);
  });
});
