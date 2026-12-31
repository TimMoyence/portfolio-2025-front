import { expect, test, type Page } from '@playwright/test';

import { ORDINATEUR, TELEPHONE, ouvrirALaTaille, sansAnimationNiContenu } from '../../ouvrir';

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

const placeDuTexte = (page: Page) =>
  page.locator('.fiche-partie p').evaluateAll((textes) =>
    textes.map((texte) => {
      const { top, width } = texte.getBoundingClientRect();
      return { top: Math.round(top), width, taille: parseFloat(getComputedStyle(texte).fontSize) };
    }),
  );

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

test('FIG-5 · sur un écran de 3840 px, le portrait reste à la taille de son fichier', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/', { width: 3840, height: 2160 });
  const portrait = (await page.locator('.guide app-portrait').boundingBox())!;

  expect(Math.round(portrait.x + portrait.width)).toBe(3840);
  expect(portrait.width).toBeLessThanOrEqual(1000);
});
