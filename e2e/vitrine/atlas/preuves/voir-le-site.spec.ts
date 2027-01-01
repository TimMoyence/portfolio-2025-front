import { expect, test } from '@playwright/test';
import { SLUGS_DES_REALISATIONS } from '../../../../src/testing/fixtures/slugs-des-realisations';
import { ouvrir, sansAnimationNiContenu } from '../../ouvrir';

const VOIR = 'Voir le site en ligne';
const SITES = [
  ['atlanticbike', 'https://www.atlanticbike.fr'],
  ['maria-naumenko', 'https://marianaumenko.com'],
  ['musaium', 'https://musaium.com'],
] as const;
const SANS_SITE = SLUGS_DES_REALISATIONS.filter(
  (slug) => !SITES.some(([avecSite]) => avecSite === slug),
);

sansAnimationNiContenu();

test.describe('PRE-2 · la fiche mène au vrai site', () => {
  for (const [slug, site] of SITES) {
    test(`PRE-2 · ${slug} : ${site}, dans un nouvel onglet, dès la tête`, async ({ page }) => {
      await ouvrir(page, `/projets/${slug}`);
      const lien = page.locator('.hero').getByRole('link', { name: VOIR });

      await expect(lien).toHaveAttribute('href', site);
      await expect(lien).toHaveAttribute('target', '_blank');
      await expect(lien).toHaveAttribute('rel', 'noopener noreferrer');
    });
  }

  for (const slug of SANS_SITE) {
    test(`PRE-2 · ${slug} : aucun lien vers un site`, async ({ page }) => {
      await ouvrir(page, `/projets/${slug}`);

      await expect(page.locator('.suite-du-recit a[href*="/contact"]')).toBeVisible();
      await expect(page.getByRole('link', { name: VOIR })).toHaveCount(0);
    });
  }
});
