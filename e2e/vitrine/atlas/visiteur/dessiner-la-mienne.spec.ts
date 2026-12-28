import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import {
  LE_VOILIER,
  adresse,
  champDuNom,
  creer,
  dessin,
  etoile,
  fenetre,
  lanceur,
  lienAffiche,
  message,
  ouvrirLaFenetre,
  relier,
  titreDuDessin,
  traits,
} from './visiteur';

const SANS_NOM = 'Donnez un nom à votre constellation.';
const COMPLET = 'Votre tracé est complet : donnez-lui un nom.';
const SIGNATURE_PNG = [0x89, 0x50, 0x4e, 0x47];

const nombreDeTraits = (trace: string | null): number => (trace?.match(/L/g) ?? []).length;

const QUARANTE = 'La Constellation du Grand Voilier Boreal';

test.describe('MIE-1 · trois étoiles et un nom', () => {
  test.beforeEach(async ({ page }) => {
    await ouvrirLaFenetre(page);
  });

  test('MIE-1 · quatre étoiles et « Le Voilier » : dessin, image PNG et lien', async ({ page }) => {
    const toiles = await page.locator('canvas').count();
    await expect(fenetre(page).getByRole('button', { name: /^Étoile \d+$/ })).toHaveCount(40);

    await creer(page, [3, 7, 12, 21], '  Le   Voilier ');

    await expect(titreDuDessin(page, 'Le Voilier')).toBeFocused();
    await expect(dessin(page)).toBeVisible();
    expect(nombreDeTraits(await traits(page))).toBe(3);
    expect(new URL(await lienAffiche(page).inputValue()).href).toBe(
      new URL(LE_VOILIER, `${adresse()}/`).href,
    );

    const attente = page.waitForEvent('download');
    await fenetre(page).getByRole('button', { name: 'Télécharger l’image' }).click();
    const image = await attente;
    expect(image.suggestedFilename()).toMatch(/\.png$/);
    const octets = await readFile(await image.path());
    expect([...octets.subarray(0, 4)]).toEqual(SIGNATURE_PNG);
    expect(octets.readUInt32BE(16)).toBeGreaterThanOrEqual(1200);
    await expect(page.locator('canvas')).toHaveCount(toiles);
  });

  test('MIE-1 · au clavier, Tab puis Entrée trois fois : trois étoiles reliées', async ({
    page,
  }) => {
    for (let pas = 0; pas < 3; pas++) {
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
    }

    await expect(fenetre(page).locator('button[aria-pressed="true"]')).toHaveCount(3);
    expect(nombreDeTraits(await traits(page))).toBe(2);
  });

  test('MIE-1 · tracé fermé accepté, même étoile de suite comptée une fois', async ({ page }) => {
    await creer(page, [3, 7, 7, 12, 3], 'Triangle');

    await expect(lienAffiche(page)).toHaveValue(/#constellation=1\.03071203\./);
  });

  for (const [numeros, attendu] of [
    [[], 'Reliez trois étoiles pour former une constellation.'],
    [[3], 'Reliez deux étoiles de plus pour former une constellation.'],
    [[3, 7], 'Reliez une étoile de plus pour former une constellation.'],
    [[3, 7, 3], 'Reliez une étoile de plus pour former une constellation.'],
  ] as const) {
    test(`MIE-1 · étoiles « ${numeros.join(', ')} » : refus d étoiles, avant celui du nom`, async ({
      page,
    }) => {
      await creer(page, numeros, '');

      await expect(message(page)).toHaveText(attendu);
      await expect(lienAffiche(page)).toHaveCount(0);
    });
  }

  for (const nom of ['', '   ', '\u202e\u200b']) {
    test(`MIE-1 · nom sans caractère visible (${nom.length}) : refus du nom`, async ({ page }) => {
      await creer(page, [3, 7, 12], nom);

      await expect(message(page)).toHaveText(SANS_NOM);
      await expect(champDuNom(page)).toBeFocused();
    });
  }

  test('MIE-1 · le 41e caractère n entre jamais', async ({ page }) => {
    await champDuNom(page).fill('a'.repeat(40));
    await champDuNom(page).press('End');
    await page.keyboard.type('b');
    await expect(champDuNom(page)).toHaveValue('a'.repeat(40));

    await champDuNom(page).fill('é'.repeat(45));
    await expect(champDuNom(page)).toHaveValue('é'.repeat(40));
  });

  for (const [cas, saisie, nom] of [
    ['en tête', `  ${QUARANTE}`, QUARANTE],
    ['au milieu', QUARANTE.replace(' du', '   du'), QUARANTE],
    ['quarante avant le nom', `${' '.repeat(40)}Nord`, 'Nord'],
    ['sens d écriture en tête', `\u202e${QUARANTE}`, QUARANTE],
  ]) {
    test(`MIE-1 · les espaces réduits ne comptent pas dans les 40 caractères : ${cas}`, async ({
      page,
    }) => {
      await creer(page, [3, 7, 12], saisie);

      await expect(titreDuDessin(page, nom)).toHaveText(nom);
    });
  }

  test('MIE-1 · le 61e point n est pas ajouté', async ({ page }) => {
    await relier(
      page,
      Array.from({ length: 60 }, (_, rang) => [3, 7, 12][rang % 3]),
    );
    const complet = await traits(page);
    expect(nombreDeTraits(complet)).toBe(59);

    await etoile(page, 21).click();

    await expect(message(page)).toHaveText(COMPLET);
    expect(await traits(page)).toBe(complet);
  });

  test('MIE-1 · la dernière étoile se retire', async ({ page }) => {
    await relier(page, [3, 7, 12]);
    await fenetre(page).getByRole('button', { name: 'Retirer la dernière étoile' }).click();

    await expect(etoile(page, 12)).toHaveAttribute('aria-pressed', 'false');
    expect(nombreDeTraits(await traits(page))).toBe(1);
  });

  test('MIE-1 · copie refusée : le lien reste affiché et sélectionnable', async ({ page }) => {
    await page.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('refusée')) },
      }),
    );
    await creer(page, [3, 7, 12, 21], 'Le Voilier');
    await fenetre(page).getByRole('button', { name: 'Copier le lien' }).click();

    await expect(lienAffiche(page)).toBeVisible();
    await lienAffiche(page).focus();
    expect(await page.evaluate(() => getSelection()?.toString())).toContain(LE_VOILIER);
  });

  test('MIE-1 · Échap ferme et rend le focus ; la fenêtre rouverte est vide', async ({ page }) => {
    await relier(page, [3, 7]);
    await page.keyboard.press('Escape');

    await expect(fenetre(page)).toHaveCount(0);
    await expect(lanceur(page)).toBeFocused();

    await lanceur(page).click();
    await expect(fenetre(page).locator('button[aria-pressed="true"]')).toHaveCount(0);
  });

  for (const width of [320, 390, 1440]) {
    test(`MIE-1 · ${width} px : chaque étoile se touche, rien ne déborde`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      const cadres = await fenetre(page)
        .getByRole('button', { name: /^Étoile \d+$/ })
        .evaluateAll((etoiles) =>
          etoiles.map((element) => {
            const { left, top, width: large, height: haut } = element.getBoundingClientRect();
            return { x: left + large / 2, y: top + haut / 2, cote: Math.min(large, haut) };
          }),
        );
      const ecarts = cadres.flatMap((un, rang) =>
        cadres.slice(rang + 1).map((autre) => Math.hypot(un.x - autre.x, un.y - autre.y)),
      );

      expect(Math.min(...cadres.map(({ cote }) => cote))).toBeGreaterThanOrEqual(24);
      expect(Math.min(...ecarts)).toBeGreaterThanOrEqual(24);
      expect(await fenetre(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    });
  }
});
