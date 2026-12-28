import { expect, test, type Page } from '@playwright/test';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { refuserWebgl2 } from '../../mouvement/ciel/contextes';
import {
  JANVIER,
  JUILLET,
  atlas,
  attendreLaVue,
  cadresDe,
  choix,
  ouvrirLeCiel,
  superpositions,
} from '../accueil/atlas';
import { creer, fenetre, lanceur } from '../visiteur/visiteur';

const DOMINANTS = /^(AtlanticBike|Maria Naumenko|Musaium),/;

const invitation = (page: Page) => atlas(page).locator('app-ma-constellation');

const ouvrirA = async (page: Page, width: number, instant = JUILLET): Promise<void> => {
  await page.setViewportSize({ width, height: 813 });
  await ouvrirLeCiel(page, { instant });
};

const cadresDessines = (page: Page) =>
  atlas(page)
    .locator('.atlas__figure')
    .evaluateAll((figures) =>
      figures.map((figure) => {
        const trait = figure.querySelector('.atlas__traits')!.getBoundingClientRect();
        return {
          nom: figure.getAttribute('data-constellation')!,
          gauche: trait.left,
          haut: trait.top + scrollY,
          droite: trait.right,
          bas: trait.bottom + scrollY,
        };
      }),
    );

const hautDeLHorizon = (page: Page): Promise<number> =>
  atlas(page)
    .locator('.atlas__horizon')
    .evaluate((ligne) => ligne.getBoundingClientRect().top + scrollY);

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('PEC-1 · le ciel prend tout l écran', () => {
  for (const width of [1280, 1440, 1920]) {
    test(`PEC-1 · ${width} px : trois projets dominent, le ciel va d un bord à l autre`, async ({
      page,
    }) => {
      await ouvrirA(page, width);
      const figures = await cadresDessines(page);
      const dominants = await atlas(page)
        .getByRole('link', { name: DOMINANTS })
        .locator('.atlas__figure')
        .evaluateAll((svg) => svg.map((figure) => parseFloat(getComputedStyle(figure).height)));

      expect(dominants).toHaveLength(3);
      expect(Math.min(...dominants)).toBeGreaterThanOrEqual(200);
      expect(Math.min(...figures.map(({ gauche }) => gauche))).toBeLessThan(width * 0.15);
      expect(Math.max(...figures.map(({ droite }) => droite))).toBeGreaterThan(width * 0.85);
      const horizon = (await atlas(page).locator('.atlas__horizon').boundingBox())!;
      expect(Math.round(horizon.x)).toBe(0);
      expect(Math.round(horizon.width)).toBe(width);
      await expect(atlas(page).locator('.atlas__horizon svg')).toBeVisible();
    });
  }

  for (const [langue, chemin] of [
    ['français', () => '/'],
    ['anglais', () => `${baseAnglaise}/en`],
  ] as const) {
    for (const instant of [JUILLET, JANVIER, '2027-04-15T09:00:00Z']) {
      test(`PEC-1 · ${langue}, ${instant} : aucune figure derrière le texte de l en-tête`, async ({
        page,
      }) => {
        exigerLaPorteSsr({ anglaise: langue === 'anglais' });
        await ouvrirLeCiel(page, { chemin: chemin(), instant });
        for (const ecran of [
          { width: 1024, height: 700 },
          { width: 1024, height: 813 },
          { width: 1366, height: 650 },
          { width: 1440, height: 813 },
          { width: 1920, height: 1000 },
        ]) {
          await page.setViewportSize(ecran);
          const textes = await cadresDe(page.locator('.hero h1, .hero .lead, .hero-cta .btn'));
          const figures = await cadresDessines(page);
          const touchees = figures.flatMap((figure) => superpositions([figure, ...textes]));
          expect(
            touchees.filter((paire) => figures.some(({ nom }) => paire.startsWith(`${nom} ×`))),
            `${ecran.width} px`,
          ).toEqual([]);
        }
      });
    }
  }

  test('PEC-1 · l aperçu se pose contre la constellation visée, dans l écran', async ({ page }) => {
    await ouvrirA(page, 1440);
    for (const lien of await atlas(page).getByRole('link').all()) {
      await lien.scrollIntoViewIfNeeded();
      await lien.hover();
      const apercu = (await atlas(page).locator('.atlas__apercu').boundingBox())!;
      const figure = (await lien.boundingBox())!;

      expect(apercu.x).toBeGreaterThanOrEqual(0);
      expect(apercu.x + apercu.width).toBeLessThanOrEqual(1440);
      const ecarts = [figure.y - apercu.y - apercu.height, apercu.y - figure.y - figure.height];

      expect(Math.min(...ecarts.map(Math.abs))).toBeLessThan(60);
      expect(apercu.x).toBeLessThan(figure.x + figure.width);
      expect(apercu.x + apercu.width).toBeGreaterThan(figure.x);
    }
  });
});

test.describe('PEC-1 · l aperçu ne gêne personne', () => {
  for (const geste of ['survol', 'clavier'] as const) {
    test(`PEC-1 · ${geste}, sous l en-tête ou en bas : l aperçu reste entier à l écran, sans couvrir le nom`, async ({
      page,
    }) => {
      await ouvrirA(page, 1440);
      const apercu = atlas(page).locator('.atlas__apercu');
      for (const lien of await atlas(page).getByRole('link').all()) {
        for (const haut of [110, 813 - 330]) {
          await page.locator('.hero-cta .btn-teal').focus();
          await page.mouse.move(2, 300);
          await expect(apercu).toHaveCount(0);
          await lien.evaluate((element, y) => {
            scrollTo(0, element.getBoundingClientRect().top + scrollY - y);
          }, haut);
          if (geste === 'survol') await lien.hover();
          else
            await lien.evaluate((element: HTMLElement) =>
              element.focus({ preventScroll: true, focusVisible: true } as FocusOptions),
            );
          await expect(apercu).toBeVisible();
          await expect.poll(async () => (await apercu.boundingBox())!.y).toBeGreaterThanOrEqual(97);
          const cadre = (await apercu.boundingBox())!;
          expect(cadre.y + cadre.height).toBeLessThanOrEqual(813);
          const nom = (await lien.locator('.atlas__nom').boundingBox())!;
          expect(cadre.y + cadre.height <= nom.y || cadre.y >= nom.y + nom.height).toBe(true);
        }
      }
    });
  }

  for (const cas of ['choisie', 'imposée sans WebGL2'] as const) {
    test(`PEC-1 · liste ${cas} : aucun aperçu`, async ({ page }) => {
      if (cas === 'choisie') {
        await ouvrirA(page, 1440);
        await choix(page).getByRole('button', { name: 'Liste' }).click();
      } else {
        await page.setViewportSize({ width: 1440, height: 813 });
        await refuserWebgl2(page);
        await page.goto('/');
      }
      await attendreLaVue(page, 'liste');

      for (const nom of [/^AtlanticBike/, /^Portail-EG/, /^Morning-Brief/]) {
        const lien = atlas(page).getByRole('link', { name: nom });
        await lien.hover();
        await lien.focus();
        await expect(atlas(page).locator('.atlas__apercu')).toHaveCount(0);
      }
    });
  }

  for (const width of [1024, 1100, 1200, 1280]) {
    test(`PEC-1 · ${width} px, onze levées : aucun lien du ciel sur un bouton de l en-tête`, async ({
      page,
    }) => {
      await ouvrirA(page, width, '2027-01-15T07:00:00Z');
      await expect(atlas(page).locator('.atlas__projet--couche')).toHaveCount(2);

      const couverts = await page
        .locator('.hero-cta .btn, .hero-cta button')
        .evaluateAll((boutons) => {
          const liens = [...document.querySelectorAll('nav.atlas a')].map((lien) =>
            lien.getBoundingClientRect(),
          );
          return boutons
            .map((bouton) => bouton.getBoundingClientRect())
            .filter((bouton) =>
              liens.some(
                (lien) =>
                  lien.left < bouton.right &&
                  bouton.left < lien.right &&
                  lien.top < bouton.bottom &&
                  bouton.top < lien.bottom,
              ),
            ).length;
        });
      expect(couverts).toBe(0);
    });
  }
});

test.describe('PEC-2 · le visiteur a sa place dans le ciel', () => {
  for (const [width, nomDuDessin] of [
    [390, 'Le Voilier'],
    [1440, 'Le Voilier'],
    [390, 'M'.repeat(40)],
    [1024, 'La constellation de mes grands-parents'],
    [1440, 'M'.repeat(40)],
  ] as const) {
    test(`PEC-2 · ${width} px, « ${nomDuDessin} » : son dessin remplace le pointillé, au-dessus de l horizon, sans rien décaler`, async ({
      page,
    }) => {
      await ouvrirA(page, width);
      const places = async () =>
        (await cadresDe(atlas(page).locator('.atlas__nom'))).map(({ nom, gauche, haut }) => [
          nom,
          Math.round(gauche),
          Math.round(haut),
        ]);
      await expect(invitation(page).locator('figure svg')).toBeVisible();
      const avant = await places();
      const horizon = await hautDeLHorizon(page);

      await lanceur(page).click();
      await creer(page, [3, 7, 12, 21], nomDuDessin);
      await page.keyboard.press('Escape');
      await expect(fenetre(page)).toHaveCount(0);

      await expect(invitation(page).locator('figure')).toContainText(nomDuDessin);
      const place = (await invitation(page).locator('figure').boundingBox())!;
      expect(place.y + place.height + (await page.evaluate(() => scrollY))).toBeLessThanOrEqual(
        await hautDeLHorizon(page),
      );
      expect(await hautDeLHorizon(page)).toBeCloseTo(horizon, 0);
      expect(await places()).toEqual(avant);
    });
  }

  for (const [instant, width] of [
    [JUILLET, 1024],
    [JUILLET, 1440],
    [JANVIER, 1024],
    [JANVIER, 390],
  ] as const) {
    test(`PEC-2 · ${width} px, ${instant} : l invitation ne touche aucun nom`, async ({ page }) => {
      await ouvrirA(page, width, instant);
      const place = invitation(page).locator('.invitation');
      await expect(place).toBeVisible();

      const [cadre] = await cadresDe(place);
      const noms = await cadresDe(atlas(page).locator('.atlas__nom, .atlas__horizon span'));
      expect(
        superpositions([cadre, ...noms]).filter((paire) => paire.startsWith(cadre.nom)),
      ).toEqual([]);
    });
  }
});
