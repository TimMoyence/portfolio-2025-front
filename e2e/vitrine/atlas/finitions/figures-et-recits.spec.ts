import { expect, test, type Page } from '@playwright/test';
import { boiteDeLaFiche } from '../../../../src/app/shared/components/atlas/trajectoire';
import { SLUGS_DES_REALISATIONS } from '../../../../src/testing/fixtures/slugs-des-realisations';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { distanceAuxTextes, figureDuCiel, lignesDesMots } from '../../mouvement/toile';
import {
  ORDINATEUR,
  TELEPHONE,
  debordement,
  ouvrirALaTaille,
  sansAnimationNiContenu,
} from '../../ouvrir';

const FICHES = ['gestion-de-chais', 'musaium', 'atlanticbike', 'portail-eg'];

const figureDeLaFiche = async (
  page: Page,
  { width, height }: { readonly width: number; readonly height: number },
) => {
  const nom = await page.locator('article.fiche').getAttribute('data-constellation');
  return figureDuCiel(nom ?? '', boiteDeLaFiche(width, height, 0));
};

const basDeLaFigure = async (
  page: Page,
  taille: { readonly width: number; readonly height: number },
): Promise<number> => Math.max(...(await figureDeLaFiche(page, taille)).sommets.map(({ y }) => y));

const ecartAuxMots = async (
  page: Page,
  taille: { readonly width: number; readonly height: number },
): Promise<number> => {
  const { sommets, segments } = await figureDeLaFiche(page, taille);
  const traits = segments.flatMap(([de, vers]) =>
    Array.from({ length: 41 }, (_, pas) => ({
      x: sommets[de].x + ((sommets[vers].x - sommets[de].x) * pas) / 40,
      y: sommets[de].y + ((sommets[vers].y - sommets[de].y) * pas) / 40,
    })),
  );
  const mots = await lignesDesMots(page, '.fiche-tete :is(h1, .kicker, .lead, .tag)');
  return Math.min(...traits.map((point) => distanceAuxTextes(point, mots)));
};

const haut = async (page: Page, selecteur: string): Promise<number> =>
  (await page.locator(selecteur).first().boundingBox())!.y;

const motsParLigne = (page: Page): Promise<readonly number[]> =>
  page.locator('h1.hero-title').evaluate((titre) => {
    const lignes = new Map<number, number>();
    const textes = document.createTreeWalker(titre, NodeFilter.SHOW_TEXT);
    while (textes.nextNode()) {
      const texte = textes.currentNode;
      let debut = 0;
      for (const mot of (texte.textContent ?? '').split(/\s/)) {
        if (mot !== '') {
          const etendue = document.createRange();
          etendue.setStart(texte, debut);
          etendue.setEnd(texte, debut + mot.length);
          const ligne = Math.round(etendue.getBoundingClientRect().bottom);
          lignes.set(ligne, (lignes.get(ligne) ?? 0) + 1);
        }
        debut += mot.length + 1;
      }
    }
    return [...lignes.values()];
  });

sansAnimationNiContenu();

test.describe('FIG-1 · la figure d une fiche se voit en entier', () => {
  for (const slug of FICHES) {
    for (const taille of [ORDINATEUR, { width: 1280, height: 800 }]) {
      test(`FIG-1 · ${slug}, ${taille.width} px : rien ne coupe la figure sous la tête`, async ({
        page,
      }) => {
        await ouvrirALaTaille(page, `/projets/${slug}`, taille);

        expect(await haut(page, '.fiche-tete + *')).toBeGreaterThan(
          (await basDeLaFigure(page, taille)) + 12,
        );
      });
    }

    test(`FIG-1 · ${slug} au téléphone : la figure au-dessus du titre, jamais derrière`, async ({
      page,
    }) => {
      await ouvrirALaTaille(page, `/projets/${slug}`, TELEPHONE);

      expect(await haut(page, '.fiche-tete .kicker')).toBeGreaterThan(
        (await basDeLaFigure(page, TELEPHONE)) + 8,
      );
      expect(await haut(page, '.fiche-tete .lead')).toBeLessThan(TELEPHONE.height - 40);
      expect(await debordement(page)).toBeLessThanOrEqual(0);
    });
  }
});

const placeDuTexte = (page: Page) =>
  page.locator('.fiche-partie p').evaluateAll((textes) =>
    textes.map((texte) => {
      const { top, width } = texte.getBoundingClientRect();
      return { top: Math.round(top), width, taille: parseFloat(getComputedStyle(texte).fontSize) };
    }),
  );

test.describe('FIG-1 · aucun mot de la tête ne touche la figure', () => {
  for (const slug of SLUGS_DES_REALISATIONS) {
    for (const langue of ['français', 'anglais']) {
      test(`FIG-1 · ${slug}, en ${langue} : la figure à plus de 8 px des mots sur ordinateur`, async ({
        page,
      }) => {
        const anglaise = langue === 'anglais';
        if (anglaise) exigerLaPorteSsr({ anglaise });
        const chemin = `/projets/${slug}`;
        for (const taille of [
          { width: 1024, height: 768 },
          { width: 1024, height: 1366 },
          { width: 1440, height: 900 },
          { width: 1536, height: 864 },
        ]) {
          await ouvrirALaTaille(page, anglaise ? `${baseAnglaise}/en${chemin}` : chemin, taille);

          expect(await ecartAuxMots(page, taille), `${taille.width} px`).toBeGreaterThan(8);
        }
      });
    }
  }

  for (const taille of [
    TELEPHONE,
    { width: 320, height: 568 },
    { width: 768, height: 600 },
    { width: 844, height: 390 },
  ]) {
    test(`FIG-1 · ${taille.width} × ${taille.height} : la figure entre le lien de retour et le titre`, async ({
      page,
    }) => {
      await ouvrirALaTaille(page, '/projets/atlanticbike', taille);

      expect(await haut(page, '.fiche-tete .kicker')).toBeGreaterThan(
        (await basDeLaFigure(page, taille)) + 8,
      );
      expect(await haut(page, '.fiche-retour')).toBeLessThan(125);
    });
  }
});

test('FIG-2 · le récit d une fiche se lit en grand, une partie après l autre', async ({ page }) => {
  await ouvrirALaTaille(page, '/projets/gestion-de-chais', ORDINATEUR);
  const parties = await placeDuTexte(page);

  expect(parties).toHaveLength(3);
  expect(new Set(parties.map(({ top }) => top)).size).toBe(3);
  expect(Math.min(...parties.map(({ width }) => width))).toBeGreaterThanOrEqual(520);
  expect(Math.min(...parties.map(({ taille }) => taille))).toBeGreaterThanOrEqual(20);
});

for (const taille of [{ width: 1280, height: 720 }, TELEPHONE]) {
  test(`FIG-2 · le récit à ${taille.width} px : encore 20 px au moins`, async ({ page }) => {
    await ouvrirALaTaille(page, '/projets/gestion-de-chais', taille);
    const tailles = (await placeDuTexte(page)).map(({ taille: lue }) => lue);

    expect(tailles).toHaveLength(3);
    expect(Math.min(...tailles)).toBeGreaterThanOrEqual(20);
  });
}

test.describe('FIG-3 · la tête d À propos est composée', () => {
  for (const taille of [ORDINATEUR, { width: 1280, height: 800 }, TELEPHONE]) {
    test(`FIG-3 · ${taille.width} px : aucun mot seul sur sa ligne dans le titre`, async ({
      page,
    }) => {
      await ouvrirALaTaille(page, '/presentation', taille);

      expect(Math.min(...(await motsParLigne(page)))).toBeGreaterThanOrEqual(2);
    });
  }

  test('FIG-3 · les réponses du tableau partent d une même colonne, près de leur question', async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/presentation', ORDINATEUR);
    const departs = await page.locator('.hero-meta-rows .v').evaluateAll((valeurs) =>
      valeurs.map((valeur) => {
        const etendue = document.createRange();
        etendue.selectNodeContents(valeur);
        return Math.round(etendue.getBoundingClientRect().left);
      }),
    );
    const question = await page.locator('.hero-meta-rows .k').first().boundingBox();

    expect(departs.length).toBeGreaterThan(3);
    expect(new Set(departs).size).toBe(1);
    expect(departs[0] - question!.x).toBeLessThan(240);
  });
});

test.describe('FIG-4 · une figure en tête de page porte son nom', () => {
  for (const [chemin, legende] of [
    ['/offer', 'constellation d’Orion'],
    ['/projets', 'constellation de Cassiopée'],
    ['/presentation', 'constellation de la Lyre'],
    ['/articles', 'constellation du Cygne'],
  ]) {
    test(`FIG-4 · ${chemin} : « ${legende} » sous la figure, absente au téléphone comme elle`, async ({
      page,
    }) => {
      await ouvrirALaTaille(page, chemin, ORDINATEUR);
      const { width, height } = ORDINATEUR;
      const boite = boiteDeLaFiche(width, height, 0);
      const nom = page.locator('.hero').getByText(legende, { exact: true });
      await expect(nom).toBeVisible();
      const place = (await nom.boundingBox())!;

      expect(place.x).toBeGreaterThanOrEqual(boite.left);
      expect(place.y).toBeGreaterThan(boite.top + boite.height * 0.85);
      expect(place.y + place.height).toBeLessThan(height);

      await page.setViewportSize(TELEPHONE);
      await expect(nom).toBeHidden();
    });
  }
});

test('FIG-5 · sur un écran de 3840 px, le portrait reste à la taille de son fichier', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/', { width: 3840, height: 2160 });
  const portrait = (await page.locator('.guide app-portrait').boundingBox())!;

  expect(Math.round(portrait.x + portrait.width)).toBe(3840);
  expect(portrait.width).toBeLessThanOrEqual(1000);
});
