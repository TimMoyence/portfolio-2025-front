import { expect, test } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../../src/app/core/config/formations/formations-en-ligne';
import { ouvrirLaFormation } from '../../vitrine/ouvrir';
import { rapportDeContraste } from '../../../src/testing/rendu/contraste';
import { baseDe, fondsSur } from './contraste';

test.describe('FIN-2 · le contour des champs se voit', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    test(`${slug} → contour de chaque saisie et de chaque option à 3:1 au moins sur ses fonds`, async ({
      page,
    }) => {
      await ouvrirLaFormation(page, slug);

      const base = await baseDe(page);
      const champs = await page
        .locator('app-atelier textarea, .hypothese__option')
        .evaluateAll((elements) =>
          elements.map((element) => {
            const fonds: string[] = [];
            for (let porteur: Element | null = element; porteur; porteur = porteur.parentElement) {
              const style = getComputedStyle(porteur);
              fonds.push(style.backgroundImage, style.backgroundColor);
            }
            return {
              nom: element.className || element.tagName.toLowerCase(),
              contour: getComputedStyle(element).borderTopColor,
              fonds: fonds.join(' '),
            };
          }),
        );

      expect(champs.length).toBeGreaterThan(0);
      for (const champ of champs) {
        for (const fond of fondsSur(base, champ.fonds)) {
          expect(rapportDeContraste(champ.contour, fond), champ.nom).toBeGreaterThanOrEqual(3);
        }
      }
    });
  }
});
