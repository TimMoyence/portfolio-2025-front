import { expect, test, type Page } from '@playwright/test';
import { baseSsr } from '../../../porte-ssr';
import { ORDINATEUR, TELEPHONE } from '../../../vitrine/ouvrir';
import { laisserPasser, perdreLeContexte } from '../../lieu/scene';
import { colonneDuFond, textesTropPales } from '../reseau/fond';
import { liens, ouvrirLaRonde, ouvrirLaRondeEnScene, ronde } from './file';

const imagesVisibles = (page: Page) =>
  liens(page).evaluateAll((tous) =>
    tous.flatMap((lien) => {
      const { left, right } = lien.getBoundingClientRect();
      if (right < 10 || left > innerWidth - 10) return [];
      const image = lien.querySelector('img');
      return [{ chargee: (image?.naturalWidth ?? 0) > 0, nom: lien.textContent!.trim() !== '' }];
    }),
  );

const exigerLesImages = async (page: Page): Promise<void> => {
  await expect
    .poll(async () => (await imagesVisibles(page)).every(({ chargee }) => chargee))
    .toBe(true);
  const visibles = await imagesVisibles(page);
  expect(visibles.length).toBeGreaterThan(1);
  expect(visibles.every(({ nom }) => nom)).toBe(true);
};

for (const viewport of [ORDINATEUR, TELEPHONE, { width: 320, height: 640 }]) {
  test(`CAR-4 · à ${viewport.width} px sans 3D : une bande d’images, sans débordement`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const demandees = new Set<string>();
    page.on('request', (requete) => {
      const dossier = /\/assets\/images\/projects\/(.+)\/[^/]+$/.exec(requete.url())?.[1];
      if (dossier) demandees.add(dossier);
    });
    await ouvrirLaRonde(page, 'schema-atlas');
    await exigerLesImages(page);
    await laisserPasser(page, 1000);

    expect(demandees.size).toBeLessThan(12);
    expect(new Set(await colonneDuFond(page)).size).toBeGreaterThan(2);
    expect(await textesTropPales(page)).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
  });
}

test('CAR-4 · sans JavaScript, douze liens avec image et nom, sans bouton', async ({ browser }) => {
  expect(baseSsr, 'le rendu serveur doit être fourni').not.toBe('');
  const contexte = await browser.newContext({ javaScriptEnabled: false, viewport: TELEPHONE });
  const page = await contexte.newPage();
  await page.goto(`${baseSsr}/fr/projets/atlanticbike`);

  await expect(liens(page)).toHaveCount(12);
  await expect(liens(page).locator('img')).toHaveCount(12);
  await expect(liens(page).nth(3).locator('.nom')).toHaveText(/Musaium/);
  await expect(ronde(page).getByRole('button')).toHaveCount(0);
  await contexte.close();
});

test('CAR-4 · scripts en échec : les images proches s’affichent quand même', async ({ page }) => {
  expect(baseSsr, 'le rendu serveur doit être fourni').not.toBe('');
  await page.route(/\.js(\?|$)/, (route) => route.abort());
  await page.goto(`${baseSsr}/fr/projets/schema-atlas`);
  await ronde(page).evaluate((section) => section.scrollIntoView({ behavior: 'instant' }));

  await exigerLesImages(page);
  expect((await imagesVisibles(page)).every(({ nom }) => nom)).toBe(true);
});

test('CAR-4 · 3D perdue en route : les images prennent la place des écrans', async ({ page }) => {
  test.slow();
  await ouvrirLaRondeEnScene(page);
  await expect(ronde(page).locator('img')).toHaveCount(0);
  await perdreLeContexte(page);

  await exigerLesImages(page);
});

test('CAR-4 · imprimée, la fiche écrit les noms en encre', async ({ page }) => {
  await ouvrirLaRonde(page, 'atlanticbike');
  await page.emulateMedia({ media: 'print' });
  const couleurs = await liens(page)
    .locator('.nom')
    .evaluateAll((noms) => noms.map((nom) => getComputedStyle(nom).color));

  expect(new Set(couleurs)).toEqual(new Set(['rgb(16, 21, 26)']));
});
