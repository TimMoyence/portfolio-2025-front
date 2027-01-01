import { expect, test } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../../src/app/core/config/formations/formations-en-ligne';
import { ouvrirLaFormation } from '../../vitrine/ouvrir';
import { poserSur, rapportDeContraste } from '../../../src/testing/rendu/contraste';

test.describe('FIN-2 · le contour des champs se voit', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    test(`${slug} → contour de chaque saisie et de chaque option à 3:1 au moins sur ses fonds`, async ({
      page,
    }) => {
      await ouvrirLaFormation(page, slug);

      const champs = await page
        .locator('app-atelier textarea, .hypothese__option')
        .evaluateAll((elements) =>
          elements.map((element) => {
            const papier = element.closest('.papier') ?? document.body;
            return {
              nom: element.className || element.tagName.toLowerCase(),
              contour: getComputedStyle(element).borderTopColor,
              fonds: [
                getComputedStyle(element).backgroundColor,
                getComputedStyle(papier).backgroundColor,
              ],
            };
          }),
        );

      expect(champs.length).toBeGreaterThan(0);
      for (const champ of champs) {
        const [propre, papier] = champ.fonds;
        for (const fond of [papier, poserSur(propre, papier)]) {
          expect(rapportDeContraste(champ.contour, fond), champ.nom).toBeGreaterThanOrEqual(3);
        }
      }
    });
  }
});
