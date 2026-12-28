import { expect, test } from '@playwright/test';
import { JANVIER, atlas, choix, ouvrirLeCiel } from '../accueil/atlas';
import { accueilServi, ouvrirLeCielAnglais } from '../accueil/site-servi';

const TAILLES = {
  grande: ['atlanticbike', 'maria-naumenko', 'musaium'],
  moyenne: [
    'asilidesign',
    'gestion-de-chais',
    'ifs-academy',
    'zenfirst-renta',
    'morning-brief',
    'portail-eg',
  ],
  petite: ['schema-atlas', 'slide-shot', 'outillage-claude', 'fourmizzz-suite'],
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('CPA-1 · la légende dit ce que montre le ciel', () => {
  test('CPA-1 · 15 juillet 2027 à 23 h : dix levées, trois sous l horizon', async ({ page }) => {
    await ouvrirLeCiel(page);

    await expect(atlas(page).locator('.atlas__legende')).toHaveText(
      /^\s*Ciel de Bordeaux à 23 h 00\s: 10 constellations levées, 3 sous l’horizon\.\s+Chaque constellation est un projet\s: choisissez-en une\.\s*$/,
    );
  });

  test('CPA-1 · 15 janvier 2027 à 22 h : le compte suit les constellations sous la ligne', async ({
    page,
  }) => {
    await ouvrirLeCiel(page, { instant: JANVIER });
    const couchees = await atlas(page).locator('.atlas__projet--couche').count();

    expect(couchees).toBeGreaterThan(0);
    await expect(atlas(page).locator('.atlas__legende')).toContainText(
      `à 22 h 00 : ${13 - couchees} constellations levées, ${couchees} sous l’horizon`,
    );
  });

  test.describe('visiteur à Tokyo', () => {
    test.use({ timezoneId: 'Asia/Tokyo' });

    for (const [cas, instant, heure] of [
      ['minuit cinq', '2027-07-15T22:05:00Z', '0 h 05'],
      ['passage à l heure d été', '2027-03-28T01:00:00Z', '3 h 00'],
    ]) {
      test(`CPA-1 · ${cas} à Bordeaux : ${heure}`, async ({ page }) => {
        await ouvrirLeCiel(page, { instant });

        await expect(atlas(page).locator('.atlas__legende')).toContainText(
          `Ciel de Bordeaux à ${heure}\u00a0:`,
        );
      });
    }
  });

  test('CPA-1 · en anglais', async ({ page }) => {
    await ouvrirLeCielAnglais(page);

    await expect(atlas(page).locator('.atlas__legende')).toHaveText(
      /^\s*Bordeaux sky at 23:00: 10 constellations up, 3 below the horizon\.\s+Every constellation is a project: pick one\.\s*$/,
    );
  });

  test('CPA-1 · au téléphone, la consigne seule, sur deux lignes au plus', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await ouvrirLeCiel(page);
    const legende = atlas(page).locator('.atlas__legende');

    await expect(legende).toContainText('Chaque constellation est un projet');
    await expect(legende.locator('.atlas__releve')).toBeHidden();
    expect((await legende.boundingBox())!.height).toBeLessThan(42);
  });

  for (const width of [600, 768]) {
    test(`CPA-1 · ${width} px : l heure, le compte et la consigne, sur deux lignes`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1024 });
      await ouvrirLeCiel(page);
      const legende = atlas(page).locator('.atlas__legende');

      await expect(legende.locator('.atlas__releve')).toBeVisible();
      expect((await legende.boundingBox())!.height).toBeLessThan(42);
    });
  }

  test('CPA-1 · en liste, aucune légende du ciel', async ({ page }) => {
    await ouvrirLeCiel(page);
    await choix(page).getByRole('button', { name: 'Liste' }).click();

    await expect(atlas(page).locator('.atlas__legende')).toBeHidden();
  });

  test('CPA-1 · le HTML servi n annonce ni heure ni compte', async ({ request }) => {
    const html = await accueilServi(request);

    expect(html).toContain('Chaque constellation est un projet');
    expect(html).not.toContain('Ciel de Bordeaux à');
  });
});

test.describe('CPA-2 · trois tailles', () => {
  for (const width of [390, 1024, 1440]) {
    test(`CPA-2 · ${width} px : la vitrine en grand, les outils en petit`, async ({ page }) => {
      await page.setViewportSize({ width, height: 813 });
      await ouvrirLeCiel(page);
      const hauteurs = Object.fromEntries(
        await atlas(page)
          .getByRole('link')
          .evaluateAll((liens) =>
            liens.map((lien) => [
              lien.getAttribute('href')!.split('/').at(-1)!,
              parseFloat(getComputedStyle(lien.querySelector('svg')!).height),
            ]),
          ),
      );
      const de = (slugs: readonly string[]): number[] => [
        ...new Set(slugs.map((slug) => hauteurs[slug])),
      ];

      expect(de(TAILLES.grande)).toHaveLength(width < 1024 ? 1 : 2);
      expect(de(TAILLES.moyenne)).toHaveLength(1);
      expect(de(TAILLES.petite)).toHaveLength(1);
      expect(Math.min(...de(TAILLES.grande))).toBeGreaterThan(de(TAILLES.moyenne)[0] * 1.2);
      expect(de(TAILLES.moyenne)[0]).toBeGreaterThan(de(TAILLES.petite)[0] * 1.2);
    });
  }
});
