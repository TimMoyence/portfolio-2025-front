import { expect, test } from '@playwright/test';
import { ETOILES_ET_POINTS, marquesDessinees, surUnGrandEcran } from '../../mouvement/toile';
import { ouvrir } from '../../ouvrir';

surUnGrandEcran();

test.describe('CAL-1 · aucun trait entre les points', () => {
  for (const chemin of ['/contact', '/growth-audit']) {
    test(`CAL-1 · ${chemin}, pointeur au centre puis un clic : les points seuls`, async ({
      page,
    }) => {
      await ouvrir(page, chemin);
      await page.mouse.move(960, 540, { steps: 4 });
      await page.clock.runFor(500);
      await page.mouse.click(1700, 700);
      await page.clock.runFor(500);
      const marques = (await marquesDessinees(page)).filter(
        (nombre) => nombre >= ETOILES_ET_POINTS,
      );

      expect(marques.length).toBeGreaterThan(10);
      expect([...new Set(marques)]).toEqual([ETOILES_ET_POINTS]);
    });
  }
});
