import { expect, test } from '@playwright/test';
import { ORDINATEUR } from '../../vitrine/ouvrir';
import { ouvrirSurLaScene } from '../lieu/scene';

test.describe('VOI-1 · le voile de lecture ne coupe jamais l’image', () => {
  test('VOI-1 · en défilant, aucun voile ne se déplace avec le texte', async ({ page }) => {
    await page.setViewportSize(ORDINATEUR);
    await ouvrirSurLaScene(page, '/');

    const voiles = await page.locator('app-home').evaluate((accueil) => {
      const voile = (element: Element) => getComputedStyle(element, '::before');
      return {
        fixe: voile(accueil).position,
        dessine: voile(accueil).backgroundImage.includes('gradient'),
        mobiles: [...accueil.querySelectorAll('.fixe')].filter(
          (texte) => !['none', 'normal'].includes(voile(texte).content),
        ).length,
      };
    });

    expect(voiles).toEqual({ fixe: 'fixed', dessine: true, mobiles: 0 });
  });
});
