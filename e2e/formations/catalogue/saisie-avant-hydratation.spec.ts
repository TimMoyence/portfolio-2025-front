import { expect, test, type Page } from '@playwright/test';
import { baseSsr, exigerLaPorteSsr } from '../../porte-ssr';
import { sansContenu } from '../../vitrine/ouvrir';

const REPONSE = 'Garde un message seulement s’il porte un lien vers l’article, sinon écarte-le.';

const javascriptCharge = (): boolean => 'Zone' in window;

const ecrireAvantLHydratation = async (
  page: Page,
  adresse: string,
  champ: string,
  texte: string,
): Promise<void> => {
  let liberer = (): void => undefined;
  const barriere = new Promise<void>((resoudre) => {
    liberer = resoudre;
  });
  await sansContenu(page);
  await page.route('**/*.js', async (route) => {
    await barriere;
    await route.continue();
  });
  await page.goto(adresse, { waitUntil: 'commit' });
  await page.locator(champ).fill(texte);
  expect(await page.evaluate(javascriptCharge)).toBe(false);
  liberer();
  await page.waitForFunction(javascriptCharge);
  await page.waitForLoadState('networkidle');
};

test.describe('FOR-5 · un texte écrit pendant le chargement reste et compte', () => {
  exigerLaPorteSsr();

  test('la réponse à un atelier reste dans le champ et peut être envoyée', async ({ page }) => {
    await ecrireAvantLHydratation(
      page,
      `${baseSsr}/fr/formations/automatiser-avec-ia`,
      '#atelier-reponse',
      REPONSE,
    );

    await expect(page.locator('#atelier-reponse')).toHaveValue(REPONSE);
    await expect(page.getByRole('button', { name: 'Faire corriger ma réponse' })).toBeEnabled();
  });

  test('la recherche du catalogue reste dans le champ et filtre les cartes', async ({ page }) => {
    await ecrireAvantLHydratation(
      page,
      `${baseSsr}/fr/formations`,
      '#recherche-de-formation',
      'valeur acquise',
    );

    await expect(page.locator('#recherche-de-formation')).toHaveValue('valeur acquise');
    await expect(page.locator('app-formations-list .formation')).toHaveCount(1);
  });
});

test.describe('BIL-3 · le texte d’un atelier ne revient jamais', () => {
  exigerLaPorteSsr();

  test('page quittée, puis « Précédent » → champ vide', async ({ page }) => {
    await sansContenu(page);
    await page.goto(`${baseSsr}/fr/formations/automatiser-avec-ia#etape-5`, {
      waitUntil: 'networkidle',
    });
    await page.locator('#atelier-reponse').fill(REPONSE);
    await page.goto(`${baseSsr}/fr/contact`, { waitUntil: 'networkidle' });
    await page.goBack({ waitUntil: 'networkidle' });

    await expect(page.locator('#atelier-reponse')).toHaveValue('');
  });
});
