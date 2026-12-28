import { expect, type Locator, type Page } from '@playwright/test';
import { attendreLaFinDuDefilement } from '../../en-vue/dans-l-ecran';
import { test } from '../../taille-du-texte/navigateur-regle';
import { debordement, ouvrirLaFormation } from '../../vitrine/ouvrir';
import { NIVEAUX_JOUES } from '../repondre-aux-hypotheses';
import { ouvrirLEtape } from './ouvrir-l-etape';

const QUATORZE_POUCES = { width: 1512, height: 860 };
const TELEPHONE = { width: 390, height: 844 };
const DEUX_ECRANS = 2 * TELEPHONE.height;

const HYPOTHESES = Object.entries(NIVEAUX_JOUES).flatMap(([slug, total]) =>
  Array.from({ length: total }, (_, rang) => ({ slug, etape: rang + 2 })),
);

const fermerLeBandeau = (page: Page): Promise<void> =>
  page.locator('.cookie-banner').getByRole('button').click();

const recouverts = (etape: Locator): Promise<string[]> =>
  etape.evaluate((racine) =>
    [...racine.querySelectorAll<HTMLElement>('a[href], button, input, textarea, summary')]
      .filter((element) => element.checkVisibility({ visibilityProperty: true }))
      .filter((element) => {
        element.scrollIntoView({ block: 'center', behavior: 'instant' });
        const { left, top, width, height } = element.getBoundingClientRect();
        const dessus = document.elementFromPoint(left + width / 2, top + height / 2);
        return dessus?.closest('.repere, .etapes') != null;
      })
      .map((element) => element.outerHTML.slice(0, 80)),
  );

test.describe('ETP-4 · une étape tient dans l’écran', () => {
  test('les 36 hypothèses sont contrôlées', () => {
    expect(HYPOTHESES).toHaveLength(36);
  });

  test.describe('14 pouces', () => {
    test.use({ viewport: QUATORZE_POUCES });

    for (const { slug, etape } of HYPOTHESES) {
      test(`${slug}, étape ${etape} → « Je valide » entier sans défiler`, async ({ page }) => {
        await ouvrirLaFormation(page, slug);
        await fermerLeBandeau(page);
        const affichee = await ouvrirLEtape(page, etape);
        await attendreLaFinDuDefilement(page);

        const bouton = await affichee.locator('.hypothese__valider').boundingBox();
        expect(await page.evaluate(() => scrollY)).toBe(0);
        expect((bouton?.y ?? NaN) + (bouton?.height ?? NaN)).toBeLessThanOrEqual(
          QUATORZE_POUCES.height,
        );
      });
    }
  });

  test.describe('téléphone', () => {
    test.use({ viewport: TELEPHONE });

    for (const { slug, etape } of HYPOTHESES) {
      test(`${slug}, étape ${etape} → deux écrans au plus, rien sous le repère ni la navigation`, async ({
        page,
      }) => {
        await ouvrirLaFormation(page, slug);
        await fermerLeBandeau(page);
        const affichee = await ouvrirLEtape(page, etape);

        const boite = await affichee.boundingBox();
        expect(boite?.height ?? Infinity).toBeLessThanOrEqual(DEUX_ECRANS);
        expect(await recouverts(affichee)).toEqual([]);
      });
    }
  });

  for (const [slug, etape] of [
    ['prompt-grand-public', 3],
    ['prompt-developpeurs', 2],
    ['automatiser-avec-ia', 4],
    ['automatiser-avec-ia', 5],
  ] as const) {
    test(`${slug}, étape ${etape}, texte à 32 px sur 320 px → ni débord ni contenu couvert`, async ({
      enTexteDe,
    }) => {
      const { debord, couverts } = await enTexteDe(32, async (page) => {
        await page.setViewportSize({ width: 320, height: 800 });
        await ouvrirLaFormation(page, slug);
        await fermerLeBandeau(page);
        const affichee = await ouvrirLEtape(page, etape);
        return { debord: await debordement(page), couverts: await recouverts(affichee) };
      });

      expect({ debord: Math.max(0, debord), couverts }).toEqual({ debord: 0, couverts: [] });
    });
  }
});
