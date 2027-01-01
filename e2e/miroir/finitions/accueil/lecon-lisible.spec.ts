import { expect, test } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../../vitrine/ouvrir';
import { avancer, tenirLeTemps } from './horloge';
import { ouvrirSurLaScene } from '../../lieu/scene';
import { textesTropPales } from '../reseau/fond';

for (const viewport of [ORDINATEUR, { width: 1024, height: 768 }, TELEPHONE]) {
  test(`QA-8 · à ${viewport.width} px, « J’enseigne aussi » se lit sur l’aube`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await tenirLeTemps(page);
    await ouvrirSurLaScene(page, '/');
    await page.locator('.lecon').evaluate((lecon) => {
      const { top, height } = lecon.getBoundingClientRect();
      scrollTo({ top: top + scrollY + (height - innerHeight) / 2, behavior: 'instant' });
    });
    await avancer(page, 20, 250);

    await expect(page.locator('.lecon h2')).toBeInViewport();
    expect(await textesTropPales(page)).toEqual([]);

    await page.locator('.lecon').getByRole('button').first().click();
    await avancer(page, 8, 250);

    await expect(page.locator('.lecon').getByRole('status')).toContainText('La seconde.');
    expect(await textesTropPales(page)).toEqual([]);
  });
}
