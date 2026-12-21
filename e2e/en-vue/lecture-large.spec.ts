import { expect, test } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../src/app/core/config/formations/formations-en-ligne';
import { attendreAngular, sansContenu } from '../vitrine/ouvrir';
import { attendreLaFinDuDefilement } from './dans-l-ecran';

const TEXTE_AU_PLUS = 44 * 16;

test.describe('COL-2 · au 14 pouces, des lignes lisibles et le titre à côté de son texte', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    test(`${slug} → aucun paragraphe plus large que 44rem`, async ({ page }) => {
      await sansContenu(page);
      await page.goto(`/formations/${slug}`);
      await attendreAngular(page);

      const tropLarges = await page
        .locator('article.formation')
        .evaluate(
          (article, auPlus) =>
            [...article.querySelectorAll('p')]
              .filter((paragraphe) => paragraphe.getBoundingClientRect().width > auPlus)
              .map(
                (paragraphe) => paragraphe.className || paragraphe.textContent!.trim().slice(0, 40),
              ),
          TEXTE_AU_PLUS,
        );

      expect(tropLarges).toEqual([]);
    });
  }

  test('automatiser-avec-ia, fin de « Pourquoi ça marche » au milieu de l’écran → son titre dans l’écran', async ({
    page,
  }) => {
    await sansContenu(page);
    await page.goto('/formations/automatiser-avec-ia');
    await attendreAngular(page);
    const partie = page.locator('section.partie').filter({
      has: page.getByRole('heading', { level: 2, name: 'Pourquoi ça marche' }),
    });

    await partie
      .locator('p')
      .last()
      .evaluate((dernier) => dernier.scrollIntoView({ block: 'center' }));
    await attendreLaFinDuDefilement(page);

    const { haut, bas, plafond } = await partie.locator('h2').evaluate((titre) => ({
      haut: titre.getBoundingClientRect().top,
      bas: titre.getBoundingClientRect().bottom,
      plafond: document.querySelector('.asili-nav')!.getBoundingClientRect().bottom,
    }));
    expect(haut).toBeGreaterThanOrEqual(plafond);
    expect(bas).toBeLessThanOrEqual(900);
  });
});
