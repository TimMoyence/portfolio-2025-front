import { expect, test } from '@playwright/test';
import { baseAnglaise, baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { demonstration, ouvrirLaDemo, ouvrirLaFiche, saisir } from '../recits/demonstration';
import { ouvrir, sansAnimationNiContenu } from '../../ouvrir';

const ADRESSE = 'mailto:contact@asilidesign.fr';

sansAnimationNiContenu();

test.describe('PRV-4 · une adresse au nom du studio', () => {
  for (const chemin of ['/fr/', '/fr/contact', '/en/', '/en/contact']) {
    test(`PRV-4 · ${chemin} : contact@asilidesign.fr, et plus aucune adresse Gmail`, async ({
      page,
      request,
    }) => {
      const anglaise = chemin.startsWith('/en');
      exigerLaPorteSsr({ anglaise });
      const adresse = `${anglaise ? baseAnglaise : baseSsr}${chemin}`;
      const html = await (await request.get(adresse)).text();
      await ouvrir(page, adresse);

      await expect(page.locator(`footer a[href="${ADRESSE}"]`)).toBeVisible();
      expect(html).not.toContain('@gmail.com');
    });
  }
});

test.describe('PRV-5 · rien n est promis qui ne soit montré', () => {
  for (const [langue, base, titre] of [
    ['fr', () => baseSsr, /^\s*Des projets\s*à regarder de près\.\s*$/],
    ['en', () => baseAnglaise, /^\s*Projects\s*worth a closer look\.\s*$/],
  ] as const) {
    test(`PRV-5 · ${langue} : le titre des réalisations invite à regarder`, async ({ page }) => {
      exigerLaPorteSsr({ anglaise: langue === 'en' });
      await ouvrir(page, `${base()}/${langue}/projets`);

      await expect(page.getByRole('heading', { level: 1 })).toHaveText(titre);
      await expect(page.locator('meta[name="description"]')).not.toHaveAttribute(
        'content',
        /preuves|proof/i,
      );
    });
  }

  for (const [slug, fr, en] of [
    [
      'gestion-de-chais',
      "L'outil est en production : chaque mouvement se retrouve lot par lot.",
      'The tool is in production: every movement can be traced batch by batch.',
    ],
    [
      'ifs-academy',
      'Le parcours est en production : vérifications, relances et récapitulatif partent sans intervention.',
      'The onboarding is in production: checks, reminders and the daily summary run on their own.',
    ],
    [
      'atlanticbike',
      "Le nouveau site est en ligne : la réservation s'y fait à toute heure, et les anciennes adresses mènent aux nouvelles pages.",
      'The new site is live: customers can book at any hour, and the old addresses lead to the new pages.',
    ],
    [
      'portail-eg',
      "Le portail réunit chaque dossier au même endroit et laisse à l'expert ce qui demande son jugement.",
      'The portal brings every file together in one place and leaves the accountant what calls for their judgement.',
    ],
    [
      'zenfirst-renta',
      "L'outil montre d'où vient chaque résultat, et le calcul peut évoluer sans tout reprendre.",
      'The tool shows where each result comes from, and the calculation can evolve without starting over.',
    ],
  ]) {
    for (const [langue, intertitre, phrase] of [
      ['fr', 'Aujourd’hui', fr],
      ['en', 'Today', en],
    ] as const) {
      test(`PRV-5 · ${slug}, ${langue} : la fiche dit ce qui est livré`, async ({ page }) => {
        await ouvrirLaFiche(page, slug, langue);
        const partie = page.locator('.fiche-partie').last();

        await expect(partie.getByRole('heading')).toHaveText(intertitre);
        await expect(partie.locator('p')).toHaveText(phrase);
      });
    }
  }
});

test.describe('PRV-6 · aucune photo d ambiance ne tient lieu de projet', () => {
  for (const [nom, dossier, alternative] of [
    [
      'Gestion de chais',
      'gestion-de-chais-demo',
      'Capture de la démonstration de gestion de chais, données fictives',
    ],
    [
      'IFS Academy',
      'ifs-academy-dauphin',
      'Capture de la fiche d’IFS Academy et de sa constellation, le Dauphin',
    ],
  ]) {
    test(`PRV-6 · ${nom} : la vignette montre ce que la fiche montre`, async ({ page }) => {
      exigerLaPorteSsr();
      await ouvrir(page, `${baseSsr}/fr/projets`);
      const image = page.locator('article.proj').filter({ hasText: nom }).locator('img');
      await image.scrollIntoViewIfNeeded();

      await expect(image).toHaveAttribute('alt', alternative);
      await expect(image).toHaveAttribute(
        'src',
        `/assets/images/projects/sur-mesure/${dossier}/1000.webp`,
      );
      await expect
        .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
        .toBeGreaterThan(0);
    });
  }
});

test.describe('PRV-6 · les cuves se lisent', () => {
  const hauteurs = (page: Parameters<typeof demonstration>[0]) =>
    demonstration(page)
      .locator('[data-cuve="assemblage"] rect')
      .evaluateAll((parts) => parts.map((part) => Math.round(part.getBoundingClientRect().height)));

  test('PRV-6 · trois cuves nommées, et l assemblage montre la part de chaque lot', async ({
    page,
  }) => {
    await ouvrirLaDemo(page, 'gestion-de-chais');
    await expect(demonstration(page).locator('svg text')).toHaveText([
      'Lot A',
      'Lot B',
      'Assemblage',
    ]);
    await saisir(page, { 'Lot A, en litres': '200', 'Lot B, en litres': '100' });

    await expect
      .poll(async () => {
        const [a, b] = await hauteurs(page);
        return Math.round((a / b) * 10) / 10;
      })
      .toBeCloseTo(2, 0);
    const teintes = await demonstration(page)
      .locator('[data-cuve="assemblage"] rect')
      .evaluateAll((parts) => parts.map((part) => getComputedStyle(part).fill));
    expect(new Set(teintes).size).toBe(2);
  });

  test('PRV-6 · au téléphone, le nom des cuves se lit à 12 px au moins', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await ouvrirLaDemo(page, 'gestion-de-chais');
    const corps = await demonstration(page)
      .locator('svg text')
      .first()
      .evaluate(
        (texte: SVGTextElement) =>
          parseFloat(getComputedStyle(texte).fontSize) * texte.getScreenCTM()!.a,
      );

    expect(corps).toBeGreaterThanOrEqual(12);
  });

  test('PRV-6 · les deux lots entiers remplissent la cuve sans déborder', async ({ page }) => {
    await ouvrirLaDemo(page, 'gestion-de-chais');
    await saisir(page, { 'Lot A, en litres': '300', 'Lot B, en litres': '200' });

    await expect
      .poll(() =>
        demonstration(page)
          .locator('[data-cuve="assemblage"]')
          .evaluate((cuve) => {
            const hauts = [...cuve.querySelectorAll('rect')].map(
              (part) => part.getBoundingClientRect().top,
            );
            return Math.round(
              Math.min(...hauts) - cuve.querySelector('.cuve')!.getBoundingClientRect().top,
            );
          }),
      )
      .toBe(0);
    await expect(demonstration(page).getByRole('status')).toContainText('500');
  });

  test('PRV-6 · un volume refusé : l assemblage est vide', async ({ page }) => {
    await ouvrirLaDemo(page, 'gestion-de-chais');
    await saisir(page, { 'Lot A, en litres': '301', 'Lot B, en litres': '100' });

    await expect(demonstration(page).getByRole('status')).toContainText('300');
    await expect.poll(() => hauteurs(page)).toEqual([0, 0]);
  });
});
