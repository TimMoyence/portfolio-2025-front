import { expect, test } from '@playwright/test';

import { ORDINATEUR, ouvrirALaTaille, sansAnimationNiContenu } from '../../ouvrir';

sansAnimationNiContenu();

test.describe('AUB-2 · les étapes forment une constellation', () => {
  for (const [chemin, etapes] of [
    ['/offer', 5],
    ['/projets', 4],
  ] as const) {
    test(`AUB-2 · ${chemin} sur ordinateur : des hauteurs inégales, la dernière au plus haut`, async ({
      page,
    }) => {
      await ouvrirALaTaille(page, chemin, ORDINATEUR);
      const hauts = await page
        .locator('app-asili-method .num')
        .evaluateAll((ronds) => ronds.map((rond) => Math.round(rond.getBoundingClientRect().top)));

      expect(hauts).toHaveLength(etapes);
      expect(new Set(hauts).size).toBe(etapes);
      expect(Math.max(...hauts) - Math.min(...hauts)).toBeGreaterThanOrEqual(90);
      expect(hauts.at(-1)).toBe(Math.min(...hauts));
    });
  }
});

test('AUB-3 · sur ordinateur, le portrait va jusqu au bord et prend la hauteur de l écran', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/', ORDINATEUR);
  const portrait = (await page.locator('.guide app-portrait').boundingBox())!;

  expect(Math.round(portrait.x + portrait.width)).toBe(ORDINATEUR.width);
  expect(portrait.height).toBeGreaterThanOrEqual(ORDINATEUR.height * 0.95);
  expect(portrait.width).toBeGreaterThanOrEqual(ORDINATEUR.width * 0.45);
});

for (const taille of [
  ORDINATEUR,
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1280, height: 1024 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
]) {
  test(`AUB-3 · ${taille.width} × ${taille.height} : la photo n est jamais agrandie au-delà de son fichier`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/', taille);
    const photo = page.locator('.guide app-portrait img');
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.complete)).toBe(true);
    const { peinte, servie } = await photo.evaluate((image: HTMLImageElement) => {
      const { width, height } = image.getBoundingClientRect();
      const { naturalWidth, naturalHeight } = image;
      return {
        peinte: Math.max(width, (height * naturalWidth) / naturalHeight),
        servie: Number(image.currentSrc.split('/').at(-1)?.replace('.webp', '')),
      };
    });

    expect(servie).toBeGreaterThanOrEqual(Math.floor(peinte));
  });
}
