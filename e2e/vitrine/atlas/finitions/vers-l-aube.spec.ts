import { expect, test } from '@playwright/test';

import { ORDINATEUR, ouvrirALaTaille, sansAnimationNiContenu } from '../../ouvrir';

sansAnimationNiContenu();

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
    const photo = page.locator('main app-portrait img');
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
