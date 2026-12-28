import { expect, test, type Page } from '@playwright/test';
import {
  ETROIT,
  ORDINATEUR,
  TELEPHONE,
  debordement,
  ouvrirALaTaille,
  sansAnimationNiContenu,
} from '../../ouvrir';

const APP_STORE = 'https://apps.apple.com/app/id6761004268';
const FICHES = [
  ['atlanticbike', ['ecran', 'telephone', 'telephone']],
  ['maria-naumenko', ['ecran', 'telephone', 'telephone']],
  ['musaium', ['telephone', 'telephone', 'telephone']],
] as const;

const vues = (page: Page) => page.locator('.vues figure');

const lire = async (page: Page) => {
  await page.locator('.vues').scrollIntoViewIfNeeded();
  return vues(page).evaluateAll((figures) =>
    Promise.all(
      figures.map(async (figure) => {
        const image = figure.querySelector('img')!;
        image.loading = 'eager';
        await image.decode();
        const fichier = new Image();
        fichier.src = image.currentSrc;
        await fichier.decode();
        const { width, height } = image.getBoundingClientRect();
        return {
          format: width > height ? 'ecran' : 'telephone',
          hauteur: Math.round(height),
          nette: fichier.naturalWidth >= Math.floor(width * devicePixelRatio),
          decrite: image.alt.length > 20,
          legendee: (figure.querySelector('figcaption')?.textContent ?? '').trim().length > 10,
        };
      }),
    ),
  );
};

sansAnimationNiContenu();

for (const [slug, formats] of FICHES) {
  test(`FIC-1 · ${slug} : l intérieur du projet se voit, chaque vue décrite et légendée`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, `/projets/${slug}`, ORDINATEUR);
    await expect(page.getByRole('heading', { name: 'À l’intérieur', level: 2 })).toBeVisible();
    const lues = await lire(page);

    expect(lues.map(({ format }) => format)).toEqual([...formats]);
    expect(lues.every(({ decrite, legendee }) => decrite && legendee)).toBe(true);
  });

  for (const taille of [ETROIT, TELEPHONE, { width: 861, height: 900 }, ORDINATEUR]) {
    test.describe(`FIC-2 · ${slug} à ${taille.width} px`, () => {
      test.use({ deviceScaleFactor: 2 });

      test(`FIC-2 · ${slug} à ${taille.width} px : vues nettes, aucun débordement`, async ({
        page,
      }) => {
        await ouvrirALaTaille(page, `/projets/${slug}`, taille);
        const lues = await lire(page);

        expect(lues.map(({ nette }) => nette)).toEqual(formats.map(() => true));
        expect(await debordement(page)).toBeLessThanOrEqual(0);
      });
    });
  }
}

for (const slug of ['atlanticbike', 'maria-naumenko', 'musaium']) {
  test(`FIC-2 · ${slug} sur ordinateur : les trois vues ont la même hauteur`, async ({ page }) => {
    await ouvrirALaTaille(page, `/projets/${slug}`, ORDINATEUR);
    const hauteurs = (await lire(page)).map(({ hauteur }) => hauteur);

    expect(Math.max(...hauteurs) - Math.min(...hauteurs)).toBeLessThanOrEqual(2);
    expect(Math.min(...hauteurs)).toBeGreaterThanOrEqual(420);
  });
}

test('FIC-3 · musaium : en ligne, et l App Store à un geste', async ({ page }) => {
  await ouvrirALaTaille(page, '/projets/musaium', TELEPHONE);
  const lien = page.locator('.fiche-tete').getByRole('link', { name: 'Voir sur l’App Store' });

  await expect(page.locator('.fiche-etiquettes')).toContainText('En ligne');
  await expect(
    lien.and(page.locator('[target="_blank"][rel="noopener noreferrer"]')),
  ).toHaveAttribute('href', APP_STORE);
});

for (const [taille, coteACote] of [
  [ORDINATEUR, true],
  [{ width: 768, height: 1024 }, true],
  [TELEPHONE, false],
  [ETROIT, false],
] as const) {
  test(`INT-7 · musaium à ${taille.width} px : les deux liens de la fiche ${coteACote ? 'se suivent' : 'passent à la ligne sans déborder'}`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/projets/musaium', taille);
    const [site, boutique] = await page
      .locator('.fiche-tete a.btn')
      .evaluateAll((liens) => liens.map((lien) => lien.getBoundingClientRect().top));

    expect(site === boutique).toBe(coteACote);
    expect(await debordement(page)).toBeLessThanOrEqual(0);
  });
}

test('FIC-3 · atlanticbike n est pas une app : aucun lien vers l App Store', async ({ page }) => {
  await ouvrirALaTaille(page, '/projets/atlanticbike', TELEPHONE);

  await expect(page.locator('.fiche-tete h1')).toBeVisible();
  await expect(page.locator('a[href*="apps.apple.com"]')).toHaveCount(0);
});

test('FIC-4 · gestion de chais : trois étiquettes, chacune sur une ligne', async ({ page }) => {
  await ouvrirALaTaille(page, '/projets/gestion-de-chais', { width: 320, height: 700 });
  const hauteurs = await page
    .locator('.fiche-etiquettes li')
    .evaluateAll((etiquettes) => etiquettes.map((etiquette) => etiquette.clientHeight));

  expect(hauteurs).toHaveLength(3);
  expect(new Set(hauteurs).size).toBe(1);
});

for (const [nom, dossier] of [
  ['Gestion de chais', 'gestion-de-chais-assemblage'],
  ['IFS Academy', 'ifs-academy-parcours'],
  ['ZenFirst Renta', 'zenfirst-renta-decision'],
]) {
  test(`FIC-5 · ${nom} : la vignette montre un détail lisible, annoncé fictif`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/projets', ORDINATEUR);
    const image = page.locator('article.proj').filter({ hasText: nom }).locator('img');
    await image.scrollIntoViewIfNeeded();

    await expect(image).toHaveAttribute('alt', /^Capture .*données fictives$/);
    await expect(image).toHaveAttribute(
      'src',
      `/assets/images/projects/sur-mesure/${dossier}/1000.webp`,
    );
    await expect
      .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
      .toBeGreaterThan(0);
  });
}
