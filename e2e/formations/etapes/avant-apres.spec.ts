import { expect, test, type Page } from '@playwright/test';
import { baseAnglaise, exigerLaPorteSsr } from '../../porte-ssr';
import { ouvrirLaFormation } from '../../vitrine/ouvrir';
import { hypotheseNumero, NIVEAUX_JOUES, poserLHypothese } from '../repondre-aux-hypotheses';

const LARGEURS_SANS_DEBORD = [
  { width: 375, height: 664 },
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
  { width: 1512, height: 860 },
];

interface Boite {
  readonly gauche: number;
  readonly droite: number;
  readonly haut: number;
  readonly bas: number;
}

const ZONES = {
  situation: '.hypothese__cas',
  jeu: '.hypothese__jeu',
  decision: '.hypothese__decision',
  avant: '.hypothese__demande section:first-of-type',
  apres: '.hypothese__demande section:last-of-type',
} as const;

const boitesDe = (page: Page): Promise<Record<keyof typeof ZONES | 'refaire', Boite>> =>
  page.locator('[data-etape]:not([hidden])').evaluate((etape, zones) => {
    const boite = (selecteur: string): Boite => {
      const { left, right, top, bottom } =
        etape.querySelector(selecteur)?.getBoundingClientRect() ?? new DOMRect(NaN, NaN, NaN, NaN);
      return { gauche: left, droite: right, haut: top, bas: bottom };
    };
    return {
      situation: boite(zones.situation),
      jeu: boite(zones.jeu),
      decision: boite(zones.decision),
      avant: boite(zones.avant),
      apres: boite(zones.apres),
      refaire: boite('.refaire'),
    };
  }, ZONES);

const debord = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('AVA-2 · la demande à sa place', () => {
  for (const viewport of [
    { width: 1512, height: 860 },
    { width: 1024, height: 768 },
  ]) {
    test.describe(`${viewport.width} px`, () => {
      test.use({ viewport });

      for (const slug of Object.keys(NIVEAUX_JOUES)) {
        test(`${slug} → avant puis après à gauche, sous la situation`, async ({ page }) => {
          await ouvrirLaFormation(page, slug);
          await poserLHypothese(page, 0, 0);
          const { situation, jeu, avant, apres } = await boitesDe(page);

          expect(avant.haut).toBeGreaterThanOrEqual(situation.bas);
          expect(avant.haut - situation.bas).toBeLessThanOrEqual(32);
          expect(apres.haut).toBeGreaterThanOrEqual(avant.bas);
          expect(avant.droite).toBeLessThanOrEqual(jeu.gauche);
          expect(apres.droite).toBeLessThanOrEqual(jeu.gauche);
        });
      }
    });
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1023, height: 768 },
  ]) {
    test.describe(`${viewport.width} px`, () => {
      test.use({ viewport });

      for (const slug of Object.keys(NIVEAUX_JOUES)) {
        test(`${slug} → avant puis après, sous la décision et au-dessus de « À refaire »`, async ({
          page,
        }) => {
          await ouvrirLaFormation(page, slug);
          await poserLHypothese(page, 0, 0);
          const { decision, avant, apres, refaire } = await boitesDe(page);

          expect(avant.haut).toBeGreaterThanOrEqual(decision.bas);
          expect(apres.haut).toBeGreaterThanOrEqual(avant.bas);
          expect(refaire.haut).toBeGreaterThanOrEqual(apres.bas);
        });
      }
    });
  }

  for (const [slug, total] of Object.entries(NIVEAUX_JOUES)) {
    test(`${slug} → un bloc par réponse, aucun défilement horizontal`, async ({ page }) => {
      await ouvrirLaFormation(page, slug);
      for (let rang = 0; rang < total; rang += 1) {
        await poserLHypothese(page, rang, 0);
        await expect(hypotheseNumero(page, rang).locator('.hypothese__demande')).toHaveCount(1);
        for (const viewport of LARGEURS_SANS_DEBORD) {
          await page.setViewportSize(viewport);
          expect(await debord(page), `${rang + 1}, ${viewport.width} px`).toBe(0);
        }
      }
    });
  }

  test.describe('en anglais', () => {
    exigerLaPorteSsr({ anglaise: true });

    for (const [slug, total] of Object.entries(NIVEAUX_JOUES)) {
      test(`${slug} → « Before » et « After », aucun défilement horizontal`, async ({ page }) => {
        await page.goto(`${baseAnglaise}/en/formations/${slug}`, { waitUntil: 'networkidle' });
        for (let rang = 0; rang < total; rang += 1) {
          await poserLHypothese(page, rang, 0);
          await expect(hypotheseNumero(page, rang).locator('.hypothese__demande h3')).toHaveText([
            'Before',
            'After',
          ]);
          for (const viewport of LARGEURS_SANS_DEBORD) {
            await page.setViewportSize(viewport);
            expect(await debord(page), `${rang + 1}, ${viewport.width} px`).toBe(0);
          }
        }
      });
    }
  });
});
