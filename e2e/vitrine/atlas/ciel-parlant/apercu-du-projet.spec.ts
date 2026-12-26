import { expect, test, type Page } from '@playwright/test';
import {
  JANVIER,
  JUILLET,
  atlas,
  cadresDe,
  ouvrirLeCiel,
  superpositions,
  textesDuCiel,
} from '../accueil/atlas';
import { ouvrirLeCielAnglais } from '../accueil/site-servi';

const apercu = (page: Page) => atlas(page).locator('.atlas__apercu');
const legende = (page: Page) => atlas(page).locator('.atlas__legende');
const lien = (page: Page, nom: RegExp) => atlas(page).getByRole('link', { name: nom });

const cadresDesLiens = (page: Page) =>
  atlas(page)
    .getByRole('link')
    .evaluateAll((liens) =>
      liens.map((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return [left, top, width, height].map(Math.round);
      }),
    );

const quitterLeCiel = async (page: Page): Promise<void> => {
  await page.mouse.move(20, 400);
  await expect(apercu(page)).toBeHidden();
};

const exigerLApercu = async (page: Page, slug: string, textes: readonly string[]) => {
  await expect(apercu(page)).toBeVisible();
  for (const texte of textes) await expect(apercu(page)).toContainText(texte);
  const image = apercu(page).locator('img');
  const source = (await image.getAttribute('src')) ?? '';
  expect(source).toContain(`/${slug}`);
  expect(source.endsWith('/360.webp')).toBe(true);
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBe(360);
};

test.use({ viewport: { width: 1440, height: 813 }, contextOptions: { reducedMotion: 'reduce' } });

test.describe('CPA-3 · une constellation visée montre son projet', () => {
  test('CPA-3 · au survol, l aperçu prend la place de la légende, et rien ne bouge', async ({
    page,
  }) => {
    await ouvrirLeCiel(page);
    const avant = await cadresDesLiens(page);
    await expect(apercu(page)).toBeHidden();

    await lien(page, /^Musaium/).hover();
    await exigerLApercu(page, 'musaium', ['Musaium', 'Culture & musées', 'Voir le projet']);
    await expect(legende(page)).toBeHidden();
    expect(await cadresDesLiens(page)).toEqual(avant);

    await quitterLeCiel(page);
    await expect(legende(page)).toBeVisible();
  });

  test('CPA-3 · au clavier, l aperçu suit le focus puis s en va avec lui', async ({ page }) => {
    await ouvrirLeCiel(page);

    await lien(page, /^AtlanticBike/).focus();
    await exigerLApercu(page, 'atlanticbike', ['AtlanticBike', 'Location de vélos']);
    await page.keyboard.press('Tab');
    await exigerLApercu(page, 'maria-naumenko', ['Maria Naumenko', 'Formation & coaching']);
    await page.locator('.hero-cta .btn-teal').focus();
    await expect(apercu(page)).toBeHidden();
  });

  for (const [geste, options] of [
    ['Cmd + clic', { modifiers: ['Meta'] }],
    ['Ctrl + clic', { modifiers: ['Control'] }],
    ['Maj + clic', { modifiers: ['Shift'] }],
    ['clic du milieu', { button: 'middle' }],
  ] as const) {
    test(`CPA-3 · ${geste} vers un nouvel onglet, puis la souris part : la légende revient`, async ({
      page,
    }) => {
      await ouvrirLeCiel(page);
      await lien(page, /^Musaium/).click({ ...options, modifiers: [...(options.modifiers ?? [])] });
      await quitterLeCiel(page);
      await expect(legende(page)).toBeVisible();
    });
  }

  test('CPA-3 · souris et clavier ensemble : le dernier geste choisit le projet', async ({
    page,
  }) => {
    await ouvrirLeCiel(page);
    await page.locator('.hero-cta button').last().focus();
    await lien(page, /^Musaium/).hover();
    await page.keyboard.press('Tab');
    await expect(apercu(page)).toContainText('AtlanticBike');

    await page.keyboard.press('Shift+Tab');
    await expect(apercu(page)).toContainText('Musaium');
  });

  for (const width of [1024, 1440]) {
    for (const instant of [JUILLET, JANVIER]) {
      test(`CPA-3 · ${width} px, ${instant} : aucune phrase d étoile ne touche un nom ni l horizon`, async ({
        page,
      }) => {
        const textes = await textesDuCiel(
          page,
          { width, instant },
          '.atlas__nom, .atlas__horizon span',
        );
        const phrases = await cadresDe(atlas(page).locator('.atlas__phrase'));

        expect(phrases).toHaveLength(13);
        expect(phrases.flatMap((phrase) => superpositions([phrase, ...textes]))).toEqual([]);
      });
    }
  }

  test('CPA-3 · la phrase affichée ne prend pas la souris du lien voisin', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1800 });
    await ouvrirLeCiel(page);
    const voles: (string | undefined)[] = [];
    await page.locator('.hero-cta button').last().focus();
    for (let rang = 0; rang < 13; rang++) {
      await page.keyboard.press('Tab');
      voles.push(
        ...(await atlas(page)
          .getByRole('link')
          .evaluateAll((liens) =>
            liens
              .filter((element) => {
                const { left, top, width } = element.getBoundingClientRect();
                const touche = document.elementFromPoint(left + width / 2, top + 4);
                return touche !== null && !element.contains(touche);
              })
              .map((element) => element.textContent?.trim()),
          )),
      );
    }

    expect(voles).toEqual([]);
  });

  test('CPA-3 · au retour d une fiche, l aperçu suit l anneau de focus', async ({ page }) => {
    await ouvrirLeCiel(page);
    await lien(page, /^Musaium/).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/projets\/musaium$/);
    await page.goBack();

    await expect(lien(page, /^Musaium/)).toBeFocused();
    const anneau = await lien(page, /^Musaium/).evaluate((element) =>
      element.matches(':focus-visible'),
    );
    await expect(apercu(page)).toBeVisible({ visible: anneau });
  });

  test('CPA-3 · en anglais', async ({ page }) => {
    await ouvrirLeCielAnglais(page);

    await lien(page, /^Musaium/).hover();
    await exigerLApercu(page, 'musaium', ['Musaium']);
    await expect(apercu(page)).toContainText('View project');
  });

  test.describe('avec mouvement', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });

    test('CPA-3 · la figure visée grandit', async ({ page }) => {
      await ouvrirLeCiel(page);
      const figure = lien(page, /^Musaium/).locator('svg');
      const largeur = () => figure.evaluate((svg) => svg.getBoundingClientRect().width);
      const avant = await largeur();
      expect(avant).toBeGreaterThan(0);
      await lien(page, /^Musaium/).hover();

      await expect.poll(largeur).toBeGreaterThan(avant * 1.08);
    });
  });
});
