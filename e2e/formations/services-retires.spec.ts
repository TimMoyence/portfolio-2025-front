import { expect, test } from '@playwright/test';
import { attendreAngular, sansContenu } from '../vitrine/ouvrir';

const SERVICES_RETIRES = /\/(presentations|lead-magnets)(\/|$)/;

const ADRESSES = [
  '/formations/automatiser-avec-ia',
  '/formations/audit-seo-diy',
  '/formations/prouver-son-code-avec-une-ia',
  '/formations/prompt-grand-public',
  '/formations/prompt-decideurs',
  '/formations/prompt-developpeurs',
  '/formations/ia-solopreneurs',
  '/formations/ia-solopreneurs/toolkit',
];

test.describe('CAT-4 · les sondages et le formulaire du toolkit ont quitté le site', () => {
  for (const adresse of ADRESSES) {
    test(`CAT-4 · ${adresse} n’appelle aucun service retiré`, async ({ page }) => {
      const appels: string[] = [];
      page.on('request', (requete) => {
        const { pathname } = new URL(requete.url());
        if (['fetch', 'xhr'].includes(requete.resourceType()) && SERVICES_RETIRES.test(pathname)) {
          appels.push(pathname);
        }
      });
      await sansContenu(page);

      await page.goto(adresse);
      await attendreAngular(page);
      await page.waitForLoadState('networkidle');

      expect(appels).toEqual([]);
      await expect(page.locator('app-slide-poll, app-toolkit-form')).toHaveCount(0);
    });
  }
});
