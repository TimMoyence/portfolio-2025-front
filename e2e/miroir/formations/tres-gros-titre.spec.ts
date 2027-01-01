import { expect } from '@playwright/test';
import { NIVEAUX_JOUES } from '../../formations/repondre-aux-hypotheses';
import { test } from '../../taille-du-texte/navigateur-regle';
import { debordement, ouvrirLaFormation } from '../../vitrine/ouvrir';

for (const slug of Object.keys(NIVEAUX_JOUES)) {
  test(`FOR-4 · ${slug} : à 32 px sur 320 px et sans césure, le titre et l’accroche tiennent dans l’écran`, async ({
    enTexteDe,
  }) => {
    const { debord, droite } = await enTexteDe(32, async (page) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await ouvrirLaFormation(page, slug);
      await page.addStyleTag({ content: '* { hyphens: manual !important }' });
      const droites = await page
        .locator('.formation__entete')
        .locator('h1, .lead')
        .evaluateAll((textes) => textes.map((texte) => texte.getBoundingClientRect().right));
      return { debord: await debordement(page), droite: Math.max(...droites) };
    });

    expect(droite).toBeLessThanOrEqual(320);
    expect(debord).toBeLessThanOrEqual(0);
  });
}
