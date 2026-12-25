import { expect, test } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../src/app/core/config/formations/formations-en-ligne';
import { ouvrirLEtape, surChaqueEtape } from '../formations/etapes/ouvrir-l-etape';
import { ouvrirLaFormation } from '../vitrine/ouvrir';
import { attendreLaFinDuDefilement } from './dans-l-ecran';

const TEXTE_AU_PLUS = 44 * 16;

test.describe('COL-2 · au 14 pouces, des lignes lisibles et le titre à côté de son texte', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    test(`${slug} → aucun paragraphe plus large que 44rem`, async ({ page }) => {
      await ouvrirLaFormation(page, slug);

      const tropLarges: string[] = [];
      await surChaqueEtape(page, async () => {
        const lus = await page
          .locator('article.formation')
          .evaluate(
            (article, auPlus) =>
              [...article.querySelectorAll('p')]
                .filter((paragraphe) => paragraphe.getBoundingClientRect().width > auPlus)
                .map(
                  (paragraphe) =>
                    paragraphe.className || paragraphe.textContent!.trim().slice(0, 40),
                ),
            TEXTE_AU_PLUS,
          );
        tropLarges.push(...lus);
      });

      expect(tropLarges).toEqual([]);
    });
  }

  test('automatiser-avec-ia, fin de « Pourquoi ça marche » au milieu de l’écran → son titre dans l’écran', async ({
    page,
  }) => {
    await ouvrirLaFormation(page, 'automatiser-avec-ia');
    const partie = await ouvrirLEtape(page, 4);
    await expect(partie.locator('h2')).toHaveText('Pourquoi ça marche');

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
