import { expect, test, type Locator, type Page } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../../src/app/core/config/formations/formations-en-ligne';
import { faireCorriger } from '../../en-vue/faire-corriger';
import { ouvrirLaFormation } from '../../vitrine/ouvrir';
import { NIVEAUX_JOUES } from '../repondre-aux-hypotheses';
import { ouvrirLEtape } from './ouvrir-l-etape';

const etapeDeLAtelier = (slug: string): number => (NIVEAUX_JOUES[slug] ?? 0) + 2;

const ATELIERS = FORMATIONS_EN_LIGNE.flatMap(({ slug }) => [
  { slug, nom: 'atelier', refaire: false },
  { slug, nom: 'refaire', refaire: true },
]);

async function ouvrirLAtelier(page: Page, slug: string, refaire: boolean): Promise<Locator> {
  if (refaire) {
    await faireCorriger(page, slug, 'corrigee');
    await expect(page.locator('app-atelier .avis__critere').first()).toBeVisible();
  } else {
    await ouvrirLaFormation(page, slug);
  }
  const etape = await ouvrirLEtape(page, etapeDeLAtelier(slug));
  return etape.locator('app-atelier').nth(refaire ? 1 : 0);
}

const zonesQuiDefilent = (atelier: Locator): Promise<string[]> =>
  atelier.locator('.atelier__enonce').evaluate((enonce) =>
    [enonce, ...enonce.querySelectorAll('*')]
      .filter((element) => {
        const { overflowY, overflowX } = getComputedStyle(element);
        const defile = (valeur: string): boolean => valeur !== 'visible' && valeur !== 'clip';
        return (
          (defile(overflowY) && element.scrollHeight > element.clientHeight + 1) ||
          (defile(overflowX) && element.scrollWidth > element.clientWidth + 1)
        );
      })
      .map((element) => element.className || element.tagName),
  );

const criteresHorsDePortee = (atelier: Locator): Promise<string[]> =>
  atelier.locator('.atelier__grille li').evaluateAll((criteres) =>
    criteres
      .filter((critere) => {
        const boite = critere.getBoundingClientRect();
        scrollTo({ top: scrollY + boite.top - innerHeight / 2, behavior: 'instant' });
        const { left, top, width, height } = critere.getBoundingClientRect();
        const vu = document.elementFromPoint(left + width / 2, top + height / 2);
        return vu === null || !critere.contains(vu);
      })
      .map((critere) => critere.textContent!.trim()),
  );

const boitesAuMemeInstant = (atelier: Locator): Promise<{ enonce: DOMRect; reponse: DOMRect }> =>
  atelier.evaluate((element) => {
    const boite = (selecteur: string): DOMRect =>
      element.querySelector(selecteur)!.getBoundingClientRect().toJSON() as DOMRect;
    return { enonce: boite('.atelier__enonce'), reponse: boite('.atelier__reponse') };
  });

test.describe('ETP-5 · l’énoncé se lit en entier', () => {
  for (const viewport of [
    { width: 1512, height: 860 },
    { width: 390, height: 844 },
  ]) {
    test.describe(`${viewport.width} px`, () => {
      test.use({ viewport });

      for (const { slug, nom, refaire } of ATELIERS) {
        test(`${slug}, ${nom} → aucun cadre qui défile, chaque critère atteint en défilant la page`, async ({
          page,
        }) => {
          const atelier = await ouvrirLAtelier(page, slug, refaire);
          const bandeau = page.locator('.cookie-banner').getByRole('button');
          if (await bandeau.isVisible()) await bandeau.click();

          expect(await atelier.locator('.atelier__grille li').count()).toBeGreaterThan(1);
          expect(await zonesQuiDefilent(atelier)).toEqual([]);
          expect(await criteresHorsDePortee(atelier)).toEqual([]);

          const { enonce, reponse } = await boitesAuMemeInstant(atelier);
          if (viewport.width >= 1024) {
            expect(enonce.right).toBeLessThanOrEqual(reponse.left);
          } else {
            expect(enonce.bottom).toBeLessThanOrEqual(reponse.top);
          }
        });
      }
    });
  }
});
