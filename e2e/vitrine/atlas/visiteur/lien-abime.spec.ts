import { expect, test } from '@playwright/test';
import { erreursDe } from '../../ouvrir';
import {
  ILLISIBLE,
  LE_VOILIER,
  arriver,
  etoile,
  fenetre,
  lanceur,
  lienNomme,
  message,
  titreDuDessin,
} from './visiteur';

const ABIMES = [
  ['trop peu d étoiles', '#constellation=1.0307'],
  ['encodage coupé', '#constellation=%E0%A4%A'],
  ['vide', '#constellation='],
  ['version 2', '#constellation=2.03071221.TGUgVm9pbGllcg'],
  ['étoile 40', '#constellation=1.030740.TGUgVm9pbGllcg'],
  ['nombre impair de chiffres', '#constellation=1.0307122.TGUgVm9pbGllcg'],
  ['deux étoiles différentes', '#constellation=1.030703.TGUgVm9pbGllcg'],
  ['même étoile deux fois de suite', '#constellation=1.03030712.TGUgVm9pbGllcg'],
  ['61 points', lienNomme('Long', '000102'.repeat(20) + '03')],
  ['nom de 41 caractères', lienNomme('a'.repeat(41))],
  ['nom avec U+202E', lienNomme('Le \u202eVoilier')],
  ['nom aux espaces doublés', lienNomme('Le  Voilier')],
  ['nom vide', '#constellation=1.030712.'],
  ['nom hors base64url', '#constellation=1.030712.TGU+Vm9p'],
  ['base64 de longueur impossible', '#constellation=1.030712.TGUgV'],
  ['nom hors UTF-8', '#constellation=1.030712._w'],
  ['10 000 étoiles', lienNomme('Trop', '0102'.repeat(5000))],
] as const;

const PIEGES = [
  ['balise', '<b>Nord</b>'],
  ['code', '<img src=x onerror=window.pirate=1>'],
  ['adresse', 'https://exemple.fr'],
] as const;

test.describe('MIE-3 · un lien abîmé reste inoffensif', () => {
  for (const [cas, fragment] of ABIMES) {
    test(`MIE-3 · ${cas} : même message, et une issue`, async ({ page }) => {
      const erreurs = erreursDe(page);
      await arriver(page, fragment);

      await expect(message(page)).toHaveText(ILLISIBLE);
      await expect(fenetre(page).getByRole('button', { name: 'Dessiner la mienne' })).toBeVisible();
      expect(erreurs).toEqual([]);
    });
  }

  test('MIE-3 · encodage coupé, collé dans un onglet déjà ouvert : même message, sans erreur', async ({
    page,
  }) => {
    const erreurs = erreursDe(page);
    await arriver(page);
    await page.evaluate(() => {
      location.href = '#constellation=%E0%A4%A';
    });

    await expect(message(page)).toHaveText(ILLISIBLE);
    expect(erreurs).toEqual([]);
  });

  for (const [cas, fragment] of [
    ['un lien abîmé', '#constellation=1.0307'],
    ['un dessin partagé', LE_VOILIER],
  ]) {
    test(`MIE-3 · #guide-titre après ${cas} : la section, sans fenêtre`, async ({ page }) => {
      await arriver(page, fragment);
      await expect(fenetre(page)).toBeVisible();
      await page.evaluate(() => {
        location.href = '#guide-titre';
      });

      await expect(fenetre(page)).toHaveCount(0);
      await expect(page.locator('#guide-titre')).toBeInViewport();
    });
  }

  test('MIE-3 · #guide-titre pendant un dessin en cours : le dessin reste', async ({ page }) => {
    await arriver(page);
    await lanceur(page).click();
    await etoile(page, 3).click();
    await page.evaluate(() => {
      location.href = '#guide-titre';
    });
    await expect(page).toHaveURL(/#guide-titre$/);

    await expect(etoile(page, 3)).toHaveAttribute('aria-pressed', 'true');
  });

  for (const [cas, nom] of PIEGES) {
    test(`MIE-3 · un nom qui est une ${cas} reste du texte`, async ({ page }) => {
      const erreurs = erreursDe(page);
      await arriver(page, lienNomme(nom));

      await expect(titreDuDessin(page, nom)).toHaveText(nom);
      await expect(titreDuDessin(page, nom).locator('*')).toHaveCount(0);
      await expect(fenetre(page).getByRole('link')).toHaveCount(0);
      expect(await page.evaluate(() => 'pirate' in window)).toBe(false);
      expect(erreurs).toEqual([]);
    });
  }

  test('MIE-3 · #guide-titre mène à la section, sans fenêtre', async ({ page }) => {
    await arriver(page, '#guide-titre');

    await expect(page.locator('#guide-titre')).toBeInViewport();
    await expect(lanceur(page)).toHaveCount(1);
    await expect(fenetre(page)).toHaveCount(0);
  });
});
