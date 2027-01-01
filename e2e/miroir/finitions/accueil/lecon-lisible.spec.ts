import { expect, test } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../../vitrine/ouvrir';
import { allerAuChapitre, avancer, ouvrirEnTenantLeTemps } from './horloge';
import { textesTropPales } from '../reseau/fond';

for (const viewport of [ORDINATEUR, { width: 1024, height: 768 }, TELEPHONE]) {
  test(`QA-8 · à ${viewport.width} px, « J’enseigne aussi » se lit sur l’aube`, async ({
    page,
  }) => {
    await ouvrirEnTenantLeTemps(page, viewport, '/');
    await allerAuChapitre(page, page.locator('.lecon'));

    await expect(page.locator('.lecon h2')).toBeInViewport();
    expect(await textesTropPales(page)).toEqual([]);

    await page.locator('.lecon').getByRole('button').first().click();
    await avancer(page, 8, 250);

    await expect(page.locator('.lecon').getByRole('status')).toContainText('La seconde.');
    expect(await textesTropPales(page)).toEqual([]);
  });
}
