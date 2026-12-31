import { expect, test, type Page } from '@playwright/test';
import {
  ORDINATEUR,
  TELEPHONE,
  debordement,
  ouvrirALaTaille,
  sansAnimationNiContenu,
} from '../../ouvrir';

const TROIS_PROJETS = ['AtlanticBike', 'Maria Naumenko', 'Musaium'];

const lignes = (page: Page) =>
  page
    .locator('app-asili-projects-grid')
    .first()
    .locator('.proj')
    .evaluateAll((cartes) =>
      cartes.map((carte) => {
        const image = carte.querySelector('.proj-shot')!.getBoundingClientRect();
        const texte = carte.querySelector('.proj-body')!.getBoundingClientRect();
        const [cote] = [
          ...(image.left >= texte.right ? ['droite'] : []),
          ...(image.right <= texte.left ? ['gauche'] : []),
        ];
        return {
          image: Math.round(image.width),
          cote: cote ?? 'dessus',
        };
      }),
    );

sansAnimationNiContenu();

test('COU-1 · l accueil montre trois réalisations, et mène aux autres', async ({ page }) => {
  await ouvrirALaTaille(page, '/', ORDINATEUR);

  await expect(page.locator('.projects-section .proj h3')).toHaveText(TROIS_PROJETS);
  await expect(
    page.locator('.projects-section').getByRole('link', { name: /Voir toutes les réalisations/ }),
  ).toHaveAttribute('href', '/projets');
});

for (const [chemin, cotes] of [
  ['/', ['gauche', 'droite', 'gauche']],
  ['/projets', ['gauche', 'droite']],
] as const) {
  test(`COU-2 · ${chemin} sur ordinateur : de grandes lignes, l image change de côté`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, chemin, ORDINATEUR);
    const lues = await lignes(page);

    expect(lues.map(({ cote }) => cote)).toEqual(cotes);
    expect(Math.min(...lues.map(({ image }) => image))).toBeGreaterThanOrEqual(640);
  });

  test(`COU-2 · ${chemin} au téléphone : l image au-dessus du texte, sans déborder`, async ({
    page,
  }) => {
    for (const width of [320, 390]) {
      await ouvrirALaTaille(page, chemin, { width, height: 844 });
      expect((await lignes(page)).map(({ cote }) => cote)).toEqual(cotes.map(() => 'dessus'));
      expect(await debordement(page)).toBeLessThanOrEqual(0);
    }
  });
}

for (const taille of [ORDINATEUR, TELEPHONE]) {
  test(`COU-3 · ${taille.width} px : sur l accueil, la méthode tient en cinq lignes, nom et délai`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/', taille);
    const etapes = page.locator('app-socle-et-elan .step');
    const hauteurs = await etapes.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().height),
    );

    await expect(etapes.locator('p')).toHaveCount(0);
    await expect(etapes.locator('.duree')).toHaveCount(5);
    expect(Math.max(...hauteurs)).toBeLessThanOrEqual(100);
    expect(hauteurs).toHaveLength(5);
  });
}

test('COU-3 · « Créer mon site » garde le détail de chaque étape', async ({ page }) => {
  await ouvrirALaTaille(page, '/offer', ORDINATEUR);

  await expect(page.locator('app-socle-et-elan .step .livrable')).toHaveCount(5);
});

test('COU-4 · au téléphone, l accueil perd au moins un cinquième de sa longueur', async ({
  page,
}) => {
  await page.clock.setFixedTime('2026-12-25T12:00:00Z');
  await ouvrirALaTaille(page, '/', TELEPHONE);
  const hauteur = await page.evaluate(() => document.body.getBoundingClientRect().height);

  expect(hauteur).toBeLessThanOrEqual(8000);
});
