import { expect, test } from '@playwright/test';
import { sansContenu, TELEPHONE } from '../ouvrir';

for (const [chemin, prioritaires] of [
  ['/projets', [0]],
  ['/', []],
] as const) {
  test(`PIM-1 · la première photo de ${chemin} : ${prioritaires.length} prioritaire, les autres à l approche`, async ({
    page,
  }) => {
    await page.setViewportSize(TELEPHONE);
    await sansContenu(page);
    await page.goto(chemin);
    const vignettes = page.locator('.proj-shot img');
    await expect(vignettes.first()).toBeAttached();

    const chargements = await vignettes.evaluateAll((images) =>
      images.map((image) => [image.getAttribute('loading'), image.getAttribute('fetchpriority')]),
    );

    expect(chargements.length).toBeGreaterThan(1);
    expect(chargements).toEqual(
      chargements.map((_, rang) =>
        prioritaires.some((premier) => premier === rang) ? ['eager', 'high'] : ['lazy', null],
      ),
    );
  });
}
