import { expect, test } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';
import { ouvrirSurLaScene } from './scene';

test.describe('TRA-2 · le sommaire des travaux mène au titre choisi', () => {
  for (const fenetre of [ORDINATEUR, TELEPHONE]) {
    for (const rang of [0, 1, 2, 3]) {
      test(`TRA-2 · famille ${rang + 1}, à ${fenetre.width} px`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.setViewportSize(fenetre);
        await ouvrirSurLaScene(page, '/projets');
        await page.getByTestId('bandeau-cookies-compris').click();
        const arrivee = page.evaluate(
          () => new Promise<void>((fini) => addEventListener('scrollend', () => fini())),
        );
        await page.locator('.sommaire a').nth(rang).click();
        await arrivee;

        const { titre, menu } = await page.evaluate((n) => {
          const haut = (selecteur: string): DOMRect[] =>
            [...document.querySelectorAll(selecteur)].map((e) => e.getBoundingClientRect());
          return {
            titre: haut('section[id^="famille-"] h2')[n]?.top ?? -1,
            menu: haut('nav.asili-nav')[0]?.bottom ?? 0,
          };
        }, rang);

        expect(titre).toBeGreaterThanOrEqual(menu);
        expect(titre).toBeLessThan(fenetre.height / 2);
      });
    }
  }
});
