import { expect, test, type Page } from '@playwright/test';
import { SLUGS_DES_REALISATIONS } from '../../../../src/testing/fixtures/slugs-des-realisations';
import { atlas, cadresDe, liensDeLAtlas, ouvrirLeCiel, superpositions } from './atlas';
import { accueilServi, ouvrirLeCielAnglais } from './site-servi';

const nomsSousLaLigne = (page: Page): Promise<readonly string[]> =>
  atlas(page).evaluate((racine) => {
    const ligne = racine.querySelector('.atlas__horizon')!.getBoundingClientRect();
    return [...racine.querySelectorAll('a')]
      .filter((lien) => lien.getBoundingClientRect().top >= ligne.bottom)
      .map((lien) => lien.getAttribute('href')!.split('/').at(-1)!)
      .sort();
  });

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('ACC-2 · les 13 réalisations se choisissent dans le ciel', () => {
  test('ACC-2 · le HTML servi porte les treize liens, famille après famille', async ({
    request,
  }) => {
    const html = await accueilServi(request);
    const debut = html.search(/<nav[^>]*class="atlas/);
    const servi = html.slice(debut, html.indexOf('</nav>', debut));

    expect(debut).toBeGreaterThan(0);
    expect([...servi.matchAll(/href="[^"]*\/projets\/([^"]+)"/g)].map(([, slug]) => slug)).toEqual(
      SLUGS_DES_REALISATIONS,
    );
  });

  test('ACC-2 · au clavier, chaque réalisation est atteinte, et Entrée ouvre Musaium', async ({
    page,
  }) => {
    await ouvrirLeCiel(page);
    await liensDeLAtlas(page).first().focus();
    const atteints: (string | null)[] = [];
    for (let rang = 0; rang < SLUGS_DES_REALISATIONS.length; rang++) {
      atteints.push(await page.evaluate(() => document.activeElement!.getAttribute('href')));
      await page.keyboard.press('Tab');
    }
    expect(atteints).toEqual(SLUGS_DES_REALISATIONS.map((slug) => `/projets/${slug}`));

    await atlas(page).getByRole('link', { name: 'Musaium, constellation de la Lyre' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/projets\/musaium$/);
  });

  test('ACC-2 · en anglais : « Musaium, Lyra constellation »', async ({ page }) => {
    await ouvrirLeCielAnglais(page);

    await expect(
      atlas(page).getByRole('link', { name: 'Musaium, Lyra constellation', exact: true }),
    ).toHaveAttribute('href', /\/projets\/musaium$/);
  });

  test('ACC-2 · 15 juillet 2027 à 23 h : Taureau, Orion et Gémeaux sous la ligne, dix au-dessus', async ({
    page,
  }) => {
    await ouvrirLeCiel(page);
    for (const largeur of [1440, 390]) {
      await page.setViewportSize({ width: largeur, height: 813 });
      expect(await nomsSousLaLigne(page), `${largeur} px`).toEqual([
        'asilidesign',
        'maria-naumenko',
        'zenfirst-renta',
      ]);
    }
  });

  for (const largeur of [390, 768, 1024, 1280, 1440, 1920]) {
    test(`ACC-2 · ${largeur} px : treize noms lisibles, cibles de 44 px, rien ne se touche`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: largeur, height: 813 });
      await ouvrirLeCiel(page);

      const noms = await cadresDe(atlas(page).locator('.atlas__nom'));
      const autres = await cadresDe(
        page.locator('.hero h1, .hero .lead, .hero-cta .btn, .choix-de-la-vue'),
      );
      expect(noms).toHaveLength(13);
      expect(superpositions([...noms, ...autres])).toEqual([]);
      expect(noms.filter(({ gauche, droite }) => gauche < 0 || droite > largeur)).toEqual([]);
      const tailles = await liensDeLAtlas(page).evaluateAll((liens) =>
        liens.map((lien) => {
          const { width, height } = lien.getBoundingClientRect();
          return Math.min(width, height);
        }),
      );
      expect(Math.min(...tailles)).toBeGreaterThanOrEqual(44);
    });
  }

  test.describe('au doigt', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 664 } });

    test('ACC-2 · un appui ouvre la fiche, les phrases ne touchent ni un nom ni une phrase', async ({
      page,
    }) => {
      await ouvrirLeCiel(page);
      const textes = await cadresDe(atlas(page).locator('.atlas__nom, .atlas__phrase'));
      expect(textes).toHaveLength(26);
      expect(superpositions(textes)).toEqual([]);

      await atlas(page)
        .getByRole('link', { name: /^Musaium/ })
        .tap();
      await expect(page).toHaveURL(/\/projets\/musaium$/);
    });
  });

  test('ACC-2 · l atlas n ajoute ni toile, ni élément cliquable sur une toile', async ({
    page,
  }) => {
    await ouvrirLeCiel(page);

    await expect(atlas(page)).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(3);
    for (const toile of await page.locator('canvas').all()) {
      await expect(toile).toHaveCSS('pointer-events', 'none');
    }
  });
});
