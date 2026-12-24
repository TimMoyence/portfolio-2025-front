import { expect, test, type Locator, type Page } from '@playwright/test';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { attendreAngular, ouvrir, sansAnimationNiContenu } from '../../ouvrir';
import { FAMILLES } from '../accueil/atlas';

const ouvrirEn = async (page: Page, width: number, height: number, chemin = '/projets') => {
  await page.setViewportSize({ width, height });
  await ouvrir(page, chemin);
  await attendreAngular(page);
  await page.evaluate(() => document.fonts.ready);
};

const famille = (page: Page, nom: string): Locator =>
  page
    .locator('app-asili-projects-grid')
    .filter({ has: page.getByRole('heading', { level: 2, name: nom, exact: true }) });

const sommaire = (page: Page): Locator =>
  page.getByRole('navigation', { name: 'Familles de réalisations' });

const margeSousLeMenu = async (page: Page, nom: string): Promise<number> => {
  const titre = page.getByRole('heading', { level: 2, name: nom, exact: true });
  await expect(titre).toBeInViewport({ ratio: 1 });
  const menu = (await page.locator('nav.asili-nav').boundingBox())!;
  return (await titre.boundingBox())!.y - menu.y - menu.height;
};

sansAnimationNiContenu();

test.describe('REA-1 · une capture se lit depuis son coin gauche, en 16:10', () => {
  for (const [chemin, width] of [
    ['/projets', 1440],
    ['/projets', 390],
    ['/', 1440],
    ['/offer', 1440],
  ] as const) {
    test(`REA-1 · ${chemin} à ${width} px : cadre 16:10, AtlanticBike entier`, async ({ page }) => {
      await ouvrirEn(page, width, 900, chemin);
      const cadres = await page.locator('.proj-shot').evaluateAll((captures) =>
        captures.map((capture) => {
          const { width: large, height: haut } = capture.getBoundingClientRect();
          return Math.round((large / haut) * 100) / 100;
        }),
      );
      const image = page.locator('.proj-link[href$="/atlanticbike"] img');

      expect(new Set(cadres)).toEqual(new Set([1.6]));
      await expect(image).toHaveCSS('object-position', '0% 0%');
    });
  }
});

test.describe('REA-2 · les outils en liste, sans grande image', () => {
  for (const width of [1440, 390]) {
    test(`REA-2 · ${width} px : quatre lignes compactes, aucune image`, async ({ page }) => {
      await ouvrirEn(page, width, 900);
      const outils = famille(page, 'Outils');
      const hauteurs = await outils
        .locator('.proj')
        .evaluateAll((lignes) => lignes.map((ligne) => ligne.getBoundingClientRect().height));

      expect(hauteurs).toHaveLength(4);
      expect(Math.max(...hauteurs)).toBeLessThan(width === 1440 ? 110 : 230);
      await expect(outils.locator('img')).toHaveCount(0);
    });
  }

  test('REA-2 · au clavier, chaque outil mène à sa fiche par son nom', async ({ page }) => {
    await ouvrirEn(page, 1440, 900);
    const outils = famille(page, 'Outils');
    for (const [nom, slug] of [
      ['Schema-Atlas', 'schema-atlas'],
      ['Slide-Shot', 'slide-shot'],
      ['Outillage-Claude', 'outillage-claude'],
      ['Fourmizzz-Suite', 'fourmizzz-suite'],
    ]) {
      await expect(outils.getByRole('link', { name: nom, exact: true })).toHaveAttribute(
        'href',
        `/projets/${slug}`,
      );
    }
    await outils.getByRole('link', { name: 'Slide-Shot', exact: true }).focus();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/projets\/slide-shot$/);
  });
});

test.describe('REA-3 · un sommaire dès l ouverture', () => {
  for (const [width, height] of [
    [390, 664],
    [1440, 813],
  ]) {
    test(`REA-3 · ${width} × ${height} : quatre familles et leur nombre, au premier écran`, async ({
      page,
    }) => {
      await ouvrirEn(page, width, height);
      const liens = sommaire(page).getByRole('link');

      await expect(liens).toHaveText(
        FAMILLES.map(([nom, nombre]) => new RegExp(`^\\s*${nom}\\s*${nombre}\\s*$`)),
      );
      const bandeau = (await page.locator('.cookie-banner').boundingBox())!;
      const cadre = (await sommaire(page).boundingBox())!;
      expect(cadre.y + cadre.height).toBeLessThanOrEqual(bandeau.y);
    });

    test(`REA-3 · ${width} px : « Outils » amène son titre sous le menu`, async ({ page }) => {
      await ouvrirEn(page, width, height);
      await sommaire(page)
        .getByRole('link', { name: /^Outils/ })
        .click();
      await expect(page).toHaveURL(/\/projets#famille-outils$/);

      expect(await margeSousLeMenu(page, 'Outils')).toBeGreaterThanOrEqual(0);
    });
  }

  for (const [nom, premier] of [
    ['Sites web', '/projets/atlanticbike'],
    ['Outils', '/projets/schema-atlas'],
  ]) {
    test(`REA-3 · au clavier, « ${nom} » mène à sa famille : Tab atteint ${premier}`, async ({
      page,
    }) => {
      await ouvrirEn(page, 1440, 813);
      await sommaire(page).getByRole('link', { name: nom }).focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#famille-/);
      expect(await margeSousLeMenu(page, nom)).toBeGreaterThanOrEqual(0);
      await expect(famille(page, nom)).toHaveCSS('outline-style', 'none');
      await page.keyboard.press('Tab');

      await expect(famille(page, nom).locator(`a[href="${premier}"]`)).toBeFocused();
    });
  }

  test('REA-3 · en anglais', async ({ page }) => {
    exigerLaPorteSsr({ anglaise: true });
    await ouvrirEn(page, 1440, 813, `${baseAnglaise}/en/projets`);

    await expect(
      page.getByRole('navigation', { name: 'Project families' }).getByRole('link').first(),
    ).toHaveText(/^\s*Websites\s*3\s*$/);
  });
});

test.describe('REA-4 · aucune rangée à trous', () => {
  test('REA-4 · 1440 px : chaque rangée de cartes atteint le bord droit de sa grille', async ({
    page,
  }) => {
    await ouvrirEn(page, 1440, 900);
    const manques = await page.locator('.proj-grid').evaluateAll((grilles) =>
      grilles.flatMap((grille) => {
        const bord = grille.getBoundingClientRect().right;
        const rangees = new Map<number, number>();
        for (const carte of grille.querySelectorAll('.proj')) {
          const { top, right } = carte.getBoundingClientRect();
          rangees.set(Math.round(top), Math.max(right, rangees.get(Math.round(top)) ?? 0));
        }
        return [...rangees.values()].map((droite) => Math.round(bord - droite));
      }),
    );

    expect(manques.length).toBeGreaterThan(4);
    expect(manques.filter((manque) => Math.abs(manque) > 1)).toEqual([]);
  });

  test('REA-4 · les deux dernières cartes du sur-mesure se partagent la largeur', async ({
    page,
  }) => {
    await ouvrirEn(page, 1440, 900);
    const largeurs = await famille(page, 'Sur-mesure')
      .locator('.proj')
      .evaluateAll((cartes) => cartes.map((carte) => carte.getBoundingClientRect().width));

    expect(largeurs).toHaveLength(5);
    expect(Math.abs(largeurs[3] - largeurs[4])).toBeLessThan(1);
    expect(largeurs[3]).toBeGreaterThan(largeurs[0] * 1.4);
  });
});

test.describe('REA-5 · au téléphone, le contenu suit le titre', () => {
  for (const [chemin, suite] of [
    ['/projets', 'h2'],
    ['/offer', 'main h2'],
    ['/presentation', '.portrait'],
  ]) {
    test(`REA-5 · ${chemin} à 390 × 844 : la suite commence avant 1,1 écran`, async ({ page }) => {
      await ouvrirEn(page, 390, 844, chemin);
      const haut = await page
        .locator(suite)
        .first()
        .evaluate((titre) => titre.getBoundingClientRect().top + scrollY);

      expect(haut).toBeLessThan(844 * 1.1);
    });
  }
});
