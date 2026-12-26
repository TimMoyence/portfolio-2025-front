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

type Boites = Record<keyof typeof ZONES | 'refaire', Boite>;

const boitesDe = (page: Page): Promise<Boites> =>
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

async function sansDebord(page: Page, question: number): Promise<void> {
  for (const viewport of LARGEURS_SANS_DEBORD) {
    await page.setViewportSize(viewport);
    expect(await debord(page), `${question}, ${viewport.width} px`).toBe(0);
  }
}

const DISPOSITIONS = [
  {
    ecrans: [
      { width: 1512, height: 860 },
      { width: 1024, height: 768 },
    ],
    place: 'avant puis après à gauche, sous la situation',
    verifier: ({ situation, jeu, avant, apres }: Boites): void => {
      expect(avant.haut).toBeGreaterThanOrEqual(situation.bas);
      expect(avant.haut - situation.bas).toBeLessThanOrEqual(32);
      expect(avant.droite).toBeLessThanOrEqual(jeu.gauche);
      expect(apres.droite).toBeLessThanOrEqual(jeu.gauche);
    },
  },
  {
    ecrans: [
      { width: 390, height: 844 },
      { width: 1023, height: 768 },
    ],
    place: 'avant puis après, sous la décision et au-dessus de « À refaire »',
    verifier: ({ decision, avant, apres, refaire }: Boites): void => {
      expect(avant.haut).toBeGreaterThanOrEqual(decision.bas);
      expect(refaire.haut).toBeGreaterThanOrEqual(apres.bas);
    },
  },
].flatMap(({ ecrans, ...disposition }) => ecrans.map((viewport) => ({ viewport, ...disposition })));

test.describe('AVA-2 · la demande à sa place', () => {
  for (const { viewport, place, verifier } of DISPOSITIONS) {
    test.describe(`${viewport.width} px`, () => {
      test.use({ viewport });

      for (const slug of Object.keys(NIVEAUX_JOUES)) {
        test(`${slug} → ${place}`, async ({ page }) => {
          await ouvrirLaFormation(page, slug);
          await poserLHypothese(page, 0, 0);

          const boites = await boitesDe(page);
          expect(boites.apres.haut).toBeGreaterThanOrEqual(boites.avant.bas);
          verifier(boites);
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
        await sansDebord(page, rang + 1);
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
          await sansDebord(page, rang + 1);
        }
      });
    }
  });
});
