import { expect, test, type Locator, type Page } from '@playwright/test';
import { ouvrirEcranEtudiantB2 } from '../../fixtures';
import { instantaneDe } from '../../impression/livret-imprime';

const B1_01 = instantaneDe('b1-01');
const B1_08 = instantaneDe('b1-08');

const TELEPHONE = { width: 375, height: 664 };
const PORTABLE = { width: 1440, height: 813 };

const rangDe = (cours: typeof B1_01, id: string): number => {
  const rang = cours.sujet.ecrans.findIndex((ecran) => ecran.id === id);
  if (rang < 0) {
    throw new Error(`${id} absent du cours`);
  }
  return rang;
};

const ATELIER = rangDe(B1_01, 'B1-01-A1-09-ATELIER-ALTERNANTS');
const ANNALE = rangDe(B1_08, 'B1-08-A4-07-CAS-NEUF');

async function ouvrir(page: Page, ecrans: readonly object[], rang: number): Promise<void> {
  await ouvrirEcranEtudiantB2(page, ecrans, rang);
  await expect(page.getByTestId('cours-contenu')).toBeVisible();
  const cookies = page.locator('app-cookie-banner').getByRole('button');
  if ((await cookies.count()) > 0) {
    await cookies.last().click();
  }
}

const premiereReponse = (page: Page): Locator =>
  page.getByTestId('cours-contenu').locator('fp-vote button, fp-numeric input').first();

async function basDe(cible: Locator): Promise<number> {
  const boite = await cible.boundingBox();
  if (boite === null) {
    throw new Error('élément sans boîte');
  }
  return boite.y + boite.height;
}

test.describe("LEC-3 · la question d'abord", () => {
  for (const { cours, ecrans, rang } of [
    { cours: 'B1-01', ecrans: B1_01.sujet.ecrans, rang: ATELIER },
    { cours: 'B1-08', ecrans: B1_08.sujet.ecrans, rang: ANNALE },
  ]) {
    test(`${cours} · au téléphone, la première réponse se voit sans défiler et le document s'ouvre d'un bouton`, async ({
      page,
    }) => {
      await page.setViewportSize(TELEPHONE);
      await ouvrir(page, ecrans, rang);
      const sujet = page.getByTestId('cours-renvoi');

      await expect(premiereReponse(page)).toBeVisible();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      expect(await basDe(premiereReponse(page))).toBeLessThanOrEqual(TELEPHONE.height);
      await expect(sujet).toBeHidden();

      await page.getByRole('button', { name: 'Voir le document' }).click();

      await expect(sujet).toBeVisible();
      await expect(premiereReponse(page)).toBeHidden();
      await expect(page.getByText('Diapositive commentée')).toBeHidden();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0);

      await page.getByRole('button', { name: 'Revenir à la question' }).click();

      await expect(sujet).toBeHidden();
      await expect(premiereReponse(page)).toBeVisible();
    });
  }

  test('garde au téléphone la réponse commencée quand on consulte le document', async ({
    page,
  }) => {
    await page.setViewportSize(TELEPHONE);
    await ouvrir(page, B1_01.sujet.ecrans, ATELIER);
    const saisie = page.getByTestId('cours-contenu').locator('fp-numeric input').first();
    await saisie.fill('42');

    await page.getByRole('button', { name: 'Voir le document' }).click();
    await page.getByRole('button', { name: 'Revenir à la question' }).click();

    await expect(saisie).toHaveValue('42');
  });

  test('montre le document à côté de la question sur un portable, sans bouton', async ({
    page,
  }) => {
    await page.setViewportSize(PORTABLE);
    await ouvrir(page, B1_01.sujet.ecrans, ATELIER);

    await expect(page.getByTestId('cours-renvoi')).toBeVisible();
    await expect(premiereReponse(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Voir le document' })).toHaveCount(0);
  });

  const ecranDe = (duree: number, rang: number, total: number): object => ({
    ...B1_01.sujet.ecrans[1],
    id: `B1-01-A${rang}-${duree}`,
    duree,
    partie: { rang, total },
  });

  for (const { attendu, ecrans, rang } of [
    { attendu: 'Partie 1 sur 4 · environ 120 min', ecrans: B1_01.sujet.ecrans, rang: 0 },
    {
      attendu: 'Partie 2 sur 4 · environ 60 min',
      ecrans: [ecranDe(30, 1, 4), ecranDe(20, 2, 4), ecranDe(25, 3, 4), ecranDe(14, 4, 4)],
      rang: 1,
    },
    {
      attendu: 'Partie 4 sur 4 · moins de 5 min',
      ecrans: [ecranDe(30, 1, 4), ecranDe(4, 4, 4)],
      rang: 1,
    },
  ]) {
    test(`annonce « ${attendu} »`, async ({ page }) => {
      await page.setViewportSize(TELEPHONE);
      await ouvrir(page, ecrans, rang);

      await expect(page.getByTestId('etudiant-partie')).toHaveText(attendu);
    });
  }
});
