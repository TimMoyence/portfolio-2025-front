import { expect, test, type Page } from '@playwright/test';
import { remplirLaJonction } from '../../fixtures';
import {
  FENETRE_LARGE,
  imprimerLeLivret,
  miseEnPageStable,
  servirLeLivret,
} from '../../impression/livret-imprime';
import { installerLePupitre, ouvrirLePupitre } from '../../palette/pupitre';
import { exigerDesContoursVisibles } from '../contour-au-clavier';

const AIR = 24;

const contoursAuClavier = (page: Page) =>
  page.locator('main :is(a, button, input):visible:enabled').evaluateAll((elements) => {
    const fondDe = (element: Element | null): string => {
      if (element === null) return getComputedStyle(document.documentElement).backgroundColor;
      const { backgroundColor } = getComputedStyle(element);
      return backgroundColor === 'rgba(0, 0, 0, 0)'
        ? fondDe(element.parentElement)
        : backgroundColor;
    };
    return elements.flatMap((element) => {
      (element as HTMLElement).focus({ preventScroll: true });
      if (!element.matches(':focus-visible')) return [];
      const { outlineColor, outlineStyle } = getComputedStyle(element);
      return [{ outlineColor, outlineStyle, fond: fondDe(element.parentElement) }];
    });
  });

test.describe('SEA-3 · la séance se lit au clavier, en paysage et à l’impression', () => {
  test('SEA-3 · à l’entrée, l’élément visé au clavier se voit', async ({ page }) => {
    await page.goto('/cours/rejoindre');
    await expect(page.locator('.student-entry')).toBeVisible();
    await page.keyboard.press('Tab');
    const contours = await contoursAuClavier(page);

    expect(contours.length).toBeGreaterThan(4);
    exigerDesContoursVisibles(contours);
  });

  test('SEA-3 · au pupitre, l’élément visé au clavier se voit, code de séance compris', async ({
    page,
  }) => {
    await installerLePupitre(page);
    await ouvrirLePupitre(page);
    await page.keyboard.press('Tab');
    const contours = await contoursAuClavier(page);

    expect(new Set(contours.map(({ fond }) => fond)).size).toBeGreaterThan(1);
    exigerDesContoursVisibles(contours);
  });

  test('SEA-3 · sur un téléphone couché, l’entrée garde son air en haut et sous l’erreur', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 932, height: 430 });
    await page.goto('/cours/rejoindre');
    await remplirLaJonction(page, '482');
    await expect(page.getByTestId('etudiant-echec')).toBeVisible();

    const { haut, bas } = await page.locator('.student-entry').evaluate((entree) => {
      const cadre = entree.getBoundingClientRect();
      const champs = entree.querySelector('.student-entry__fields')?.getBoundingClientRect();
      const erreur = entree.querySelector('[role="alert"]')?.getBoundingClientRect();
      return {
        haut: (champs?.top ?? NaN) - cadre.top,
        bas: cadre.bottom - (erreur?.bottom ?? NaN),
      };
    });

    expect(haut).toBeGreaterThanOrEqual(AIR);
    expect(bas).toBeGreaterThanOrEqual(AIR);
  });

  test('SEA-3 · l’en-tête du livret s’imprime à la même taille quelle que soit la fenêtre', async ({
    page,
  }) => {
    const slug = await servirLeLivret(page, 'b2-01');
    const tailles: string[] = [];
    for (const fenetre of [{ width: 700, height: 600 }, FENETRE_LARGE]) {
      await imprimerLeLivret(page, slug, 'sujet', fenetre);
      await miseEnPageStable(page);
      tailles.push(
        await page.locator('.livret__entete').evaluate((entete) => {
          const titre = entete.querySelector('h1');
          const corps = titre === null ? '' : getComputedStyle(titre).fontSize;
          return `${corps}, ${Math.round(entete.getBoundingClientRect().height)} px`;
        }),
      );
    }

    expect(tailles[1]).toBe(tailles[0]);
  });
});
