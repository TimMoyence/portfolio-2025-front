import { expect } from '@playwright/test';
import { test } from '../../../taille-du-texte/navigateur-regle';
import { atlas, cadresDe, ouvrirLeCiel, superpositions, textesDuCiel } from '../accueil/atlas';
import { ouvrirLeCielAnglais } from '../accueil/site-servi';

test.use({ hasTouch: true, isMobile: true, contextOptions: { reducedMotion: 'reduce' } });

test.describe('CPA-4 · le ciel dès le premier écran du téléphone', () => {
  test('CPA-4 · 360 × 640 : deux figures entières', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await ouvrirLeCiel(page);
    const bas = await atlas(page)
      .locator('svg')
      .evaluateAll((figures) =>
        figures
          .map((figure) => figure.getBoundingClientRect().bottom)
          .sort((un, autre) => un - autre),
      );

    expect(bas[1]).toBeLessThanOrEqual(640);
  });

  for (const instant of ['2027-04-15T03:00:00Z', '2027-04-15T09:00:00Z', '2027-04-15T15:00:00Z']) {
    for (const width of [320, 375, 1024]) {
      test(`CPA-4 · au doigt, ${width} px, ${instant} : aucun texte du ciel n en touche un autre`, async ({
        page,
      }) => {
        const textes = await textesDuCiel(
          page,
          { width, instant },
          '.atlas__nom, .atlas__metier, .atlas__horizon span, .atlas__legende',
        );

        expect(textes).toHaveLength(28);
        expect(superpositions(textes)).toEqual([]);
      });
    }

    for (const [langue, width] of [
      ['fr', 1024],
      ['en', 320],
    ] as const) {
      test(`CPA-4 · texte à 24 px, au doigt, ${langue}, ${width} px, ${instant} : aucun texte du ciel n en touche un autre`, async ({
        enTexteDe,
      }) => {
        await enTexteDe(
          24,
          async (page) => {
            await page.setViewportSize({ width, height: 813 });
            await (langue === 'en'
              ? ouvrirLeCielAnglais(page, instant)
              : ouvrirLeCiel(page, { instant }));
            const metiers = atlas(page).locator('.atlas__metier').filter({ visible: true });

            await expect(metiers).toHaveCount(13);
            expect(
              superpositions(
                await cadresDe(
                  atlas(page).locator(
                    '.atlas__nom, .atlas__metier, .atlas__horizon span, .atlas__legende',
                  ),
                ),
              ),
            ).toEqual([]);
          },
          { hasTouch: true, isMobile: true, reducedMotion: 'reduce' },
        );
      });
    }
  }

  for (const [width, height] of [
    [375, 667],
    [390, 664],
    [390, 844],
    [412, 823],
    [430, 932],
  ]) {
    test(`CPA-4 · ${width} × ${height}, bandeau lu : deux projets entiers, aucun vide en haut`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await ouvrirLeCiel(page);
      await page.locator('.cookie-banner').getByRole('button').tap();
      await expect(page.locator('.cookie-banner')).toBeHidden();
      const entiers = await atlas(page)
        .locator('a')
        .evaluateAll(
          (liens) =>
            liens.filter((element) => element.getBoundingClientRect().bottom <= innerHeight).length,
        );
      const vide = await page.evaluate(
        () =>
          document.querySelector('.hero .kicker')!.getBoundingClientRect().top -
          document.querySelector('nav.asili-nav')!.getBoundingClientRect().bottom,
      );

      expect(entiers).toBeGreaterThanOrEqual(2);
      expect(vide).toBeLessThan(48);
    });
  }
});
