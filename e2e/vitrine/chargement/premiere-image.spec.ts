import { expect, test } from '@playwright/test';
import { sansContenu, TELEPHONE } from '../ouvrir';

for (const chemin of ['/projets', '/']) {
  test(`PIM-1 · ${chemin} s ouvre sur du texte : chaque photo attend l approche`, async ({
    page,
  }) => {
    await page.setViewportSize(TELEPHONE);
    await sansContenu(page);
    await page.goto(chemin);
    const photos = page.locator('main img');
    await expect(photos.first()).toBeAttached();

    const chargements = await photos.evaluateAll((images) =>
      images.map((image) => image.getAttribute('loading')),
    );

    expect(chargements.length).toBeGreaterThan(1);
    expect(new Set(chargements)).toEqual(new Set(['lazy']));
  });
}
