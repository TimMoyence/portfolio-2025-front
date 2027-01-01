import { expect, test } from '@playwright/test';
import { zPublishedArticleResponseDto } from '../../../contrat/zod.gen';
import { intercepterApi, servirJson, servirSansContenu } from '../../fixtures';
import { ORDINATEUR, ouvrirALaTaille, TELEPHONE } from '../../vitrine/ouvrir';
import { edition } from '../vitrine/lecture';

test.describe('QA-5 · une édition s’ouvre sur son titre, sans écran vide', () => {
  for (const taille of [ORDINATEUR, TELEPHONE]) {
    test(`QA-5 · en ${taille.width} px, le titre suit le menu`, async ({ page }) => {
      const parue = edition('2026-12-23', 'Le piège était à côté d’axios');
      await intercepterApi(page, (route, chemin) =>
        chemin.endsWith(parue.slug)
          ? servirJson(route, zPublishedArticleResponseDto, parue)
          : servirSansContenu(route),
      );
      await ouvrirALaTaille(page, `/articles/${parue.slug}`, taille);
      await expect(page.locator('h1')).toHaveText(parue.title);
      const menu = (await page.locator('.asili-nav__inner').boundingBox())!;
      const titre = (await page.locator('h1').boundingBox())!;

      expect(titre.y - menu.y - menu.height).toBeLessThan(taille.height * 0.15);
      expect(titre.y - menu.y - menu.height).toBeGreaterThan(16);
    });
  }
});
