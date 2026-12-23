import { expect, test, type Page } from '@playwright/test';
import { baseAnglaise, baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { alphaDe, rapportDeContraste } from '../../../../src/testing/rendu/contraste';
import { NUIT } from '../../../palette/nuit';
import { attendreAngular, erreursDe, ouvrir, sansContenu } from '../../ouvrir';
import {
  atlas,
  attendreLaVue,
  choix,
  liensDeLAtlas,
  ouvrirLeCiel,
  superpositions,
  cadresDe,
} from './atlas';
import { ouvrirLeCielAnglais, placesDuTitreEtDuBouton } from './site-servi';
import {
  agirSurLeContexte,
  lireLesContextes,
  refuserWebgl2,
  retenirLesContextes,
} from '../../mouvement/ciel/contextes';

const CLE = 'fp.vue-des-realisations';

const FAMILLES = [
  ['Sites web', 3],
  ['Apps mobiles', 1],
  ['Sur-mesure', 5],
  ['Outils', 4],
];

const cadresDesBoutons = (page: Page) =>
  page.locator('.hero-cta .btn').evaluateAll((boutons) =>
    boutons.map((bouton) => {
      const { left, right } = bouton.getBoundingClientRect();
      return { gauche: left, droite: right };
    }),
  );

const passerEnListe = async (page: Page): Promise<void> => {
  await choix(page).getByRole('button', { name: 'Liste' }).click();
  await attendreLaVue(page, 'liste');
};

const famillesVisibles = (page: Page) =>
  atlas(page)
    .locator('.atlas__famille')
    .evaluateAll((familles) =>
      familles.map((famille) => {
        const titre = famille.querySelector('.atlas__titre')!;
        const visible = titre.checkVisibility();
        return [visible ? titre.textContent?.trim() : '', famille.querySelectorAll('a').length];
      }),
    );

const recharger = async (page: Page): Promise<void> => {
  await page.reload();
  await attendreAngular(page);
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('ACC-4 · la vue Liste et le choix retenu', () => {
  test('ACC-4 · « Liste » range les treize liens par famille, et tient après rechargement', async ({
    page,
  }) => {
    await ouvrirLeCiel(page);
    const titres = await page.getByRole('heading', { level: 2 }).count();
    await expect(choix(page).getByRole('button', { name: 'Ciel' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await passerEnListe(page);
    expect(await famillesVisibles(page)).toEqual(FAMILLES);
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(titres);
    await expect(atlas(page).getByRole('heading')).toHaveCount(0);

    await recharger(page);
    await attendreLaVue(page, 'liste');
    await expect(liensDeLAtlas(page)).toHaveCount(13);
    await expect(choix(page).getByRole('button', { name: 'Liste' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  for (const largeur of [390, 1280, 1440]) {
    test(`ACC-4 · ${largeur} px : la liste ne touche ni le titre ni les boutons`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: largeur, height: 720 });
      await ouvrirLeCiel(page);
      await passerEnListe(page);

      const cadres = await cadresDe(
        page.locator('.atlas__nom, .atlas__titre, .hero h1, .hero .lead, .hero-cta .btn'),
      );
      expect(cadres.length).toBeGreaterThan(17);
      expect(superpositions(cadres)).toEqual([]);
    });
  }

  for (const illisible of ['{', '"planisphère"', '12']) {
    test(`ACC-4 · valeur enregistrée illisible (${illisible}) : le ciel, comme sans choix`, async ({
      page,
    }) => {
      await page.addInitScript(([cle, valeur]) => localStorage.setItem(cle, valeur), [
        CLE,
        illisible,
      ] as const);

      await ouvrirLeCiel(page);
      await expect(choix(page)).toBeVisible();
    });
  }

  test('ACC-4 · WebGL2 refusé : la liste, aucun choix affiché, « Ciel » reste retenu', async ({
    page,
  }) => {
    await page.addInitScript((cle) => localStorage.setItem(cle, '"ciel"'), CLE);
    await refuserWebgl2(page);
    await sansContenu(page);
    await ouvrir(page, '/');
    await attendreAngular(page);

    await attendreLaVue(page, 'liste');
    expect(await famillesVisibles(page)).toEqual(FAMILLES);
    await expect(liensDeLAtlas(page)).toHaveCount(13);
    await expect(page.getByRole('button', { name: 'Ciel' })).toHaveCount(0);
    expect(await page.evaluate((cle) => localStorage.getItem(cle), CLE)).toBe('"ciel"');
  });

  test('ACC-4 · stockage refusé : le choix vaut pour la page, sans erreur', async ({ page }) => {
    const erreurs = erreursDe(page);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw new DOMException('refusé', 'SecurityError');
        },
      });
    });
    await ouvrirLeCiel(page);

    await passerEnListe(page);
    await choix(page).getByRole('button', { name: 'Ciel' }).click();
    await attendreLaVue(page, 'ciel');
    expect(erreurs).toEqual([]);
  });

  test('ACC-4 · contexte perdu en cours de visite : les treize liens restent', async ({ page }) => {
    await retenirLesContextes(page);
    await ouvrirLeCiel(page);

    await agirSurLeContexte(page, 'loseContext');
    await expect
      .poll(async () => (await lireLesContextes(page)).map(({ perdu }) => perdu))
      .toEqual([true]);
    await expect(liensDeLAtlas(page)).toHaveCount(13);
    await expect(liensDeLAtlas(page).first()).toBeVisible();
  });

  test('ACC-4 · la vue choisie se distingue à 3:1 au moins, sur la nuit et de l autre', async ({
    page,
  }) => {
    await ouvrirLeCiel(page);

    for (const vue of ['Ciel', 'Liste']) {
      const bouton = choix(page).getByRole('button', { name: vue });
      await bouton.click();
      await expect(bouton).toHaveAttribute('aria-pressed', 'true');
      const fond = await bouton.evaluate((element) => getComputedStyle(element).backgroundColor);
      expect(alphaDe(fond), vue).toBe(1);
      expect(rapportDeContraste(fond, NUIT), vue).toBeGreaterThanOrEqual(3);
    }
  });

  for (const absence of ['WebGL2 refusé', 'sans JavaScript'] as const) {
    test(`ACC-4 · ${absence}, 1280 px : aucun vide entre les deux boutons`, async ({ browser }) => {
      exigerLaPorteSsr();
      const page = await browser.newPage({
        javaScriptEnabled: absence !== 'sans JavaScript',
        viewport: { width: 1280, height: 720 },
      });
      if (absence === 'WebGL2 refusé') await refuserWebgl2(page);
      await page.goto(`${baseSsr}/fr`);
      if (absence === 'WebGL2 refusé') await attendreLaVue(page, 'liste');

      const cadres = await cadresDesBoutons(page);
      await page.close();
      expect(cadres[1].gauche - cadres[0].droite).toBeCloseTo(12, 0);
    });
  }

  for (const [largeur, hauteur] of [
    [360, 640],
    [390, 664],
    [1024, 768],
    [1180, 820],
    [1440, 813],
  ]) {
    test(`ACC-4 · WebGL2 refusé, ${largeur} × ${hauteur} : du HTML servi à la liste, ni le titre ni le bouton ne bougent`, async ({
      page,
    }) => {
      exigerLaPorteSsr();
      await page.setViewportSize({ width: largeur, height: hauteur });
      await sansContenu(page);
      await refuserWebgl2(page);
      let laisserPasser = (): void => undefined;
      const attente = new Promise<void>((suite) => (laisserPasser = suite));
      await page.route(/\.js(\?|$)/, async (route) => {
        await attente;
        await route.continue();
      });
      await page.goto(`${baseSsr}/fr`, { waitUntil: 'commit' });
      await expect(page.locator('.hero-cta .btn-teal')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const avant = await placesDuTitreEtDuBouton(page);
      await expect(atlas(page)).toHaveAttribute('data-vue', 'attente');

      laisserPasser();
      await attendreLaVue(page, 'liste');

      expect(await placesDuTitreEtDuBouton(page)).toEqual(avant);
    });
  }

  test('ACC-4 · en anglais : « Sky » et « List »', async ({ page }) => {
    await ouvrirLeCielAnglais(page);

    await expect(choix(page).getByRole('button')).toHaveText(['Sky', 'List']);
  });

  test('ACC-4 · /privacy, section 9 : la vue choisie est déclarée, en français et en anglais', async ({
    page,
  }) => {
    exigerLaPorteSsr({ anglaise: true });
    for (const [adresse, texte] of [
      [`${baseSsr}/fr/privacy`, /Vue des réalisations.*le poste retient/],
      [`${baseAnglaise}/en/privacy`, /Projects view.*your device remembers/],
    ] as const) {
      await page.goto(adresse);
      await expect(page.locator('#cookies li').filter({ hasText: texte })).toHaveCount(1);
    }
  });
});
