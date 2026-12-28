import { expect, type Page } from '@playwright/test';
import { poserLHypothese } from '../formations/repondre-aux-hypotheses';
import { creer, fenetre, ouvrirLaFenetre } from '../vitrine/atlas/visiteur/visiteur';
import { debordement, ouvrir, sansContenu } from '../vitrine/ouvrir';
import { test } from './navigateur-regle';

const TELEPHONES = [320, 360, 375, 390];

const FORMATION = '/formations/prompt-grand-public';

const CHEMINS = [
  '/',
  '/offer',
  '/contact',
  '/projets',
  '/projets/atlanticbike',
  '/growth-audit',
  '/presentation',
  '/articles',
  FORMATION,
];

const boutonsCoupes = (page: Page): Promise<{ vus: number; coupes: string[] }> =>
  page.evaluate(() => {
    const cadreVisible = (element: Element): { gauche: number; droite: number } => {
      const cadre = { gauche: 0, droite: innerWidth };
      for (let bloc = element.parentElement; bloc !== null; bloc = bloc.parentElement) {
        if (bloc !== document.body && getComputedStyle(bloc).overflowX === 'hidden') {
          const { left, right } = bloc.getBoundingClientRect();
          cadre.gauche = Math.max(cadre.gauche, left);
          cadre.droite = Math.min(cadre.droite, right);
        }
      }
      return cadre;
    };
    const boutons = [
      ...document.querySelectorAll(
        '.asili-nav__inner > a, .asili-burger, .asili-logo__metier, main .btn',
      ),
    ].filter((element) => element.getClientRects().length > 0);
    return {
      vus: boutons.length,
      coupes: boutons.flatMap((element) => {
        const { left, right } = element.getBoundingClientRect();
        const { gauche, droite } = cadreVisible(element);
        return left < gauche - 0.5 || right > droite + 0.5
          ? [
              `${element.className} : ${Math.round(left)} → ${Math.round(right)}, visible ${Math.round(gauche)} → ${Math.round(droite)}`,
            ]
          : [];
      }),
    };
  });

for (const [taille, largeur] of [
  [20, 320],
  [24, 390],
] as const) {
  test(`JUR-1 · navigateur à ${taille} px, écran de ${largeur} px : aucune page ne défile en largeur`, async ({
    enTexteDe,
  }) => {
    const debords = await enTexteDe(taille, async (page) => {
      await sansContenu(page);
      await page.setViewportSize({ width: largeur, height: 800 });
      const lus = [];
      for (const chemin of CHEMINS) {
        await ouvrir(page, chemin);
        await page.evaluate(() => document.fonts.ready);
        lus.push([chemin, await debordement(page)]);
      }
      return lus;
    });

    expect(debords.filter(([, debord]) => Number(debord) > 0)).toEqual([]);
  });
}

for (const [taille, largeur] of [
  [20, 320],
  [24, 360],
  [24, 390],
] as const) {
  test(`JUR-1 · navigateur à ${taille} px, écran de ${largeur} px : une constellation placée garde ses boutons à l écran`, async ({
    enTexteDe,
  }) => {
    const { coupes, debord } = await enTexteDe(taille, async (page) => {
      await page.setViewportSize({ width: largeur, height: 800 });
      await ouvrirLaFenetre(page);
      await creer(page, [3, 7, 12, 21], 'Le Voilier');
      await fenetre(page).getByRole('button', { name: 'La placer dans le ciel' }).click();
      await expect(page.getByRole('button', { name: 'Partager Le Voilier' })).toBeVisible();
      return { ...(await boutonsCoupes(page)), debord: await debordement(page) };
    });

    expect({ coupes, debord: Math.max(0, debord) }).toEqual({ coupes: [], debord: 0 });
  });
}

test.describe('REM-4 · sur téléphone, menu et boutons restent dans l écran', () => {
  for (const taille of [16, 20] as const) {
    for (const chemin of CHEMINS) {
      test(`REM-4 · ${chemin}, navigateur à ${taille} px`, async ({ enTexteDe }) => {
        const releves = await enTexteDe(taille, async (page) => {
          await sansContenu(page);
          await ouvrir(page, chemin);
          if (chemin === FORMATION) await poserLHypothese(page, 0, 0);
          await page.evaluate(() => document.fonts.ready);
          const parLargeur = [];
          for (const largeur of TELEPHONES) {
            await page.setViewportSize({ width: largeur, height: 800 });
            parLargeur.push({ largeur, ...(await boutonsCoupes(page)) });
          }
          return parLargeur;
        });

        expect(Math.min(...releves.map(({ vus }) => vus))).toBeGreaterThan(2);
        expect(
          releves.flatMap(({ largeur, coupes }) => coupes.map((b) => `${largeur} · ${b}`)),
        ).toEqual([]);
      });
    }

    test(`REM-4 · navigateur à ${taille} px : le métier sous le logo s affiche dès qu il tient`, async ({
      enTexteDe,
    }) => {
      const affiches = await enTexteDe(taille, async (page) => {
        await sansContenu(page);
        await ouvrir(page, '/');
        const lus = [];
        for (const largeur of [320, 360, 640]) {
          await page.setViewportSize({ width: largeur, height: 800 });
          lus.push(await page.locator('.asili-nav__inner .asili-logo__metier').isVisible());
        }
        return lus;
      });

      expect(affiches).toEqual([false, taille === 16, true]);
    });
  }

  test('REM-4 · au réglage normal, le bouton de l’hypothèse reste sur une ligne à 320 px', async ({
    enTexteDe,
  }) => {
    const hauteurs = await enTexteDe(16, async (page) => {
      await sansContenu(page);
      await ouvrir(page, FORMATION);
      await poserLHypothese(page, 0, 0);
      const lues = [];
      for (const largeur of [320, 640]) {
        await page.setViewportSize({ width: largeur, height: 800 });
        lues.push(
          await page
            .locator('.hypothese__resultat .btn')
            .first()
            .evaluate((bouton) => bouton.getBoundingClientRect().height),
        );
      }
      return lues;
    });

    expect(hauteurs[0]).toBe(hauteurs[1]);
  });
});
