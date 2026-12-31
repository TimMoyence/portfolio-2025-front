import { expect } from '@playwright/test';
import { test } from '../../taille-du-texte/navigateur-regle';
import { ouvrir, sansContenu } from '../../vitrine/ouvrir';

test.describe('TXT-1 · en très gros texte, l’accueil se lit l’un sous l’autre', () => {
  for (const taille of [24, 32] as const) {
    for (const width of [320, 390]) {
      test(`TXT-1 · texte à ${taille} px sur ${width} px de large`, async ({ enTexteDe }) => {
        const lu = await enTexteDe(
          taille,
          async (page) => {
            await sansContenu(page);
            await ouvrir(page, '/');
            await expect(page.locator('app-lieu')).toHaveAttribute('data-scene', 'plate');
            await page.evaluate(() => document.fonts.ready);
            return page.locator('.ouverture').evaluate((ouverture) => {
              const cadre = (cible: string): DOMRect =>
                (ouverture.querySelector(cible) as Element).getBoundingClientRect();
              const menu = document.querySelector('.asili-nav')?.getBoundingClientRect();
              const suivants = [cadre('.titre'), cadre('.lien'), cadre('.dit p')];
              return {
                sousLeMenu: suivants[0].top >= (menu?.bottom ?? Infinity) - 1,
                dansLOrdre: suivants
                  .slice(1)
                  .every(({ top }, rang) => top >= suivants[rang].bottom - 1),
                debordement: document.documentElement.scrollWidth - innerWidth,
              };
            });
          },
          { viewport: { width, height: 800 } },
        );

        expect(lu).toEqual({ sousLeMenu: true, dansLOrdre: true, debordement: 0 });
      });
    }
  }
});
