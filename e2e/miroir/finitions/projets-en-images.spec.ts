import { expect, test, type Page } from '@playwright/test';
import { ORDINATEUR, ouvrirALaTaille, sansContenu } from '../../vitrine/ouvrir';

const lignes = (page: Page) =>
  page.locator('app-liste-de-projets a').evaluateAll((liens) =>
    liens.map((lien) => {
      const image = lien.querySelector('img') as HTMLElement;
      const vue = image.getBoundingClientRect();
      const textes = [...document.querySelectorAll('app-liste-de-projets :is(h3, .texte)')];
      const couverts = textes.filter((texte) => {
        const boite = texte.getBoundingClientRect();
        return (
          boite.left < vue.right - 1 &&
          boite.right > vue.left + 1 &&
          boite.top < vue.bottom - 1 &&
          boite.bottom > vue.top + 1
        );
      });
      return { visible: getComputedStyle(image).opacity === '1', couverts: couverts.length };
    }),
  );

test.describe('QA-7 · en ordinateur, chaque projet montre son image sans cacher de texte', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const taille of [ORDINATEUR, { width: 1024, height: 768 }]) {
    for (const chemin of ['/projets', '/offer', '/']) {
      test(`QA-7 · ${chemin} à ${taille.width} px, au repos puis au survol`, async ({ page }) => {
        await sansContenu(page);
        await ouvrirALaTaille(page, chemin, taille);
        const auRepos = await lignes(page);
        await page.locator('app-liste-de-projets a').first().hover();
        const auSurvol = await lignes(page);

        expect(auRepos.length).toBeGreaterThan(0);
        for (const ligne of [...auRepos, ...auSurvol]) {
          expect(ligne).toEqual({ visible: true, couverts: 0 });
        }
      });
    }
  }
});
