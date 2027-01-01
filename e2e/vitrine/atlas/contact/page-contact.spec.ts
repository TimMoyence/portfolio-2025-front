import { expect, test, type Page } from '@playwright/test';
import { alphaDe } from '../../../../src/testing/rendu/contraste';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { ouvrirALaTaille, sansAnimationNiContenu } from '../../ouvrir';

const ADRESSES = ['mailto:contact@asilidesign.fr', 'tel:+33698503282'];

const COORDONNEES = ADRESSES.map((adresse) => `.hero a[href="${adresse}"]`);

const ouvrirLeContact = (page: Page, width: number, height: number, chemin = '/contact') =>
  ouvrirALaTaille(page, chemin, { width, height });

const basDe = async (page: Page, selecteur: string): Promise<number> => {
  const { y, height } = (await page.locator(selecteur).first().boundingBox())!;
  return y + height;
};

const pastilles = (page: Page) => page.locator('main form fieldset label');

const quitterLesPastilles = async (page: Page): Promise<void> => {
  await page.mouse.move(0, 0);
  await page.locator('#besoin').focus();
};

sansAnimationNiContenu();

test.describe('CON-1 · tout commence au premier écran', () => {
  for (const { width, height, reperes } of [
    { width: 1440, height: 813, reperes: [...COORDONNEES, '#besoin'] },
    { width: 1280, height: 720, reperes: [...COORDONNEES, '#besoin'] },
    { width: 390, height: 844, reperes: [...COORDONNEES, '#besoin'] },
    { width: 390, height: 664, reperes: COORDONNEES },
  ]) {
    test(`CON-1 · ${width} × ${height} : ${reperes.length} repères au-dessus du bandeau`, async ({
      page,
    }) => {
      await ouvrirLeContact(page, width, height);
      const bandeau = (await page.locator('.cookie-banner').boundingBox())!;
      const bas = await Promise.all(reperes.map((repere) => basDe(page, repere)));

      expect(Math.max(...bas)).toBeLessThanOrEqual(bandeau.y);
    });
  }

  test('CON-1 · en anglais, les coordonnées sont dans l ouverture', async ({ page }) => {
    exigerLaPorteSsr({ anglaise: true });
    await ouvrirLeContact(page, 1440, 813, `${baseAnglaise}/en/contact`);

    await expect(page.locator('.hero').getByRole('link', { name: /^Phone/ })).toBeVisible();
  });
});

test.describe('CON-2 · l activité se choisit d une pastille', () => {
  test('CON-2 · 1440 px : les six activités tiennent sur une ligne', async ({ page }) => {
    await ouvrirLeContact(page, 1440, 900);
    const hauts = await pastilles(page).evaluateAll((labels) =>
      labels.map((label) => Math.round(label.getBoundingClientRect().top)),
    );

    expect(hauts).toHaveLength(6);
    expect(new Set(hauts).size).toBe(1);
  });

  test('CON-2 · 390 px : trois lignes au plus, chaque pastille haute d au moins 44 px', async ({
    page,
  }) => {
    await ouvrirLeContact(page, 390, 844);
    const boites = await pastilles(page).evaluateAll((labels) =>
      labels.map((label) => {
        const { top, height } = label.getBoundingClientRect();
        return { top: Math.round(top), height };
      }),
    );

    expect(new Set(boites.map(({ top }) => top)).size).toBeLessThanOrEqual(3);
    expect(Math.min(...boites.map(({ height }) => height))).toBeGreaterThanOrEqual(44);
  });

  test('CON-2 · la pastille choisie se distingue encore, souris et focus partis', async ({
    page,
  }) => {
    await ouvrirLeContact(page, 1440, 900);
    const fonds = () =>
      pastilles(page).evaluateAll((labels) =>
        labels.map((label) => getComputedStyle(label).backgroundColor),
      );
    const [auRepos] = await fonds();
    await pastilles(page).first().click();
    await page.keyboard.press('ArrowRight');
    const commerce = page.getByRole('radio', { name: 'Commerce' });
    await expect(commerce).toBeChecked();
    await expect(commerce).toHaveCSS('outline-style', 'solid');
    await quitterLesPastilles(page);

    await expect
      .poll(async () => (await fonds()).map((fond) => fond !== auRepos))
      .toEqual([false, true, false, false, false, false]);
  });

  for (const [rendu, media] of [
    ['couleurs forcées', { forcedColors: 'active' }],
    ['impression', { media: 'print' }],
  ] as const) {
    test(`CON-2 · ${rendu} : une coche marque la pastille choisie, elle seule`, async ({
      page,
    }) => {
      await ouvrirLeContact(page, 1440, 900);
      await page.emulateMedia(media);
      const coches = pastilles(page).getByText('✓');
      await expect(coches.filter({ visible: true })).toHaveCount(0);
      await page.getByRole('radio', { name: 'Artisan' }).check();
      await quitterLesPastilles(page);

      await expect(pastilles(page).first().getByText('✓')).toBeVisible();
      await expect(coches.filter({ visible: true })).toHaveCount(1);
    });
  }
});

test.describe('CON-3 · les coordonnées ne se répètent pas', () => {
  test('CON-3 · un seul lien par coordonnée dans la page, sans bloc de fin', async ({ page }) => {
    await ouvrirLeContact(page, 1440, 900);
    for (const adresse of ADRESSES) {
      await expect(page.locator(`main a[href="${adresse}"]`)).toHaveCount(1);
    }
    await expect(page.locator('main h2')).toHaveText([
      'Questions fréquentes avant de me contacter',
    ]);
  });
});

test.describe('CON-4 · le formulaire se lit sur un panneau opaque', () => {
  for (const width of [1440, 390]) {
    test(`CON-4 · ${width} px : le papier derrière les champs`, async ({ page }) => {
      await ouvrirLeContact(page, width, 900);
      const fond = await page
        .locator('form', { has: page.locator('#besoin') })
        .evaluate(
          (formulaire) =>
            getComputedStyle(formulaire.closest('.papier') ?? formulaire).backgroundColor,
        );

      expect(alphaDe(fond)).toBe(1);
    });
  }
});

test.describe('CON-5 · les questions fréquentes en titres légers', () => {
  test('CON-5 · chaque question garde la graisse de la charte', async ({ page }) => {
    await ouvrirLeContact(page, 1440, 900);
    const graisses = await page
      .locator('main summary')
      .evaluateAll((titres) => titres.map((titre) => getComputedStyle(titre).fontWeight));

    expect(graisses).toEqual(['400', '400', '400', '400']);
  });
});
