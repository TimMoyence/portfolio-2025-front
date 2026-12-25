import { expect, test } from '@playwright/test';
import ATELIERS_SERVIS from '../../../contrat/ateliers-servis.gen.json';
import { FORMATIONS_EN_LIGNE } from '../../../src/app/core/config/formations/formations-en-ligne';
import { suivreVersLAtelier } from '../../formations/etapes/ouvrir-l-etape';

const REPONSE =
  'I keep a message only if it carries a link and a date from the last 48 hours. I read the list every morning.';

test.use({
  baseURL: process.env['BANC_URL_FRONT_ANGLAIS'] ?? 'http://localhost:4011',
  locale: 'en-GB',
});

test.describe('NAV-2 · le même parcours en anglais sur le vrai back', () => {
  for (const { slug } of FORMATIONS_EN_LIGNE) {
    const { en } = ATELIERS_SERVIS[slug];
    for (const width of [375, 1280]) {
      test(`NAV-2 · ${slug} en anglais à ${width} px : l’atelier répond et ouvre le corrigé anglais`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/en/formations/${slug}`);

        await suivreVersLAtelier(page);
        await page.locator('#atelier-reponse').pressSequentially(REPONSE, { delay: 20 });
        await page.getByRole('button', { name: 'Mark my answer' }).click();

        const premier = page.locator('app-atelier').first();
        await expect(premier.locator('.atelier__echec')).toHaveText(
          'Marking is unavailable for now. Compare with the model answer.',
        );
        await expect(premier.locator('.atelier__corrige p')).toHaveText(en.corrige);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      });
    }
  }
});
