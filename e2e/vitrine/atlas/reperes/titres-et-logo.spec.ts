import { expect, test, type Page } from '@playwright/test';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { ouvrir, ouvrirLeTiroir, sansContenu } from '../../ouvrir';

const NOM_FRANCAIS = 'Asili Design Sites web & apps mobiles, accueil';
const NOM_ANGLAIS = 'Asili Design Websites & mobile apps, home';

const niveauxDesTitres = (page: Page): Promise<number[]> =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
      .filter((titre) => titre.getClientRects().length > 0)
      .map((titre) => Number(titre.tagName.slice(1))),
  );

const sauts = (niveaux: readonly number[]): string[] =>
  niveaux.flatMap((niveau, rang) =>
    rang > 0 && niveau > niveaux[rang - 1] + 1 ? [`h${niveaux[rang - 1]} puis h${niveau}`] : [],
  );

test.beforeEach(async ({ page }) => {
  await sansContenu(page);
});

for (const chemin of ['/', '/contact', '/terms', '/projets/musaium']) {
  test(`REP-2 · titres dans l'ordre et logo sous son nom affiché · ${chemin}`, async ({ page }) => {
    await ouvrir(page, chemin);

    const pied = page.getByRole('contentinfo');
    const niveaux = await niveauxDesTitres(page);

    expect(niveaux[0]).toBe(1);
    expect(sauts(niveaux)).toEqual([]);
    await expect(pied.getByRole('navigation', { name: 'Plan du site' })).toBeVisible();
    for (const zone of [page.getByRole('navigation', { name: 'Navigation principale' }), pied]) {
      await expect(zone.locator('a.asili-logo')).toHaveAccessibleName(NOM_FRANCAIS);
    }
  });
}

test("REP-2 · titres dans l'ordre et logo sous son nom affiché · tiroir du téléphone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await ouvrir(page, '/');
  await ouvrirLeTiroir(page);

  await expect(page.locator('.asili-nav.ouvert a.asili-logo')).toHaveAccessibleName(NOM_FRANCAIS);
});

test("REP-2 · titres dans l'ordre et logo sous son nom affiché · anglais", async ({ page }) => {
  exigerLaPorteSsr({ anglaise: true });
  await ouvrir(page, `${baseAnglaise}/en`);

  await expect(page.locator('.asili-nav a.asili-logo')).toHaveAccessibleName(NOM_ANGLAIS);
  await expect(page.locator('.asili-footer a.asili-logo')).toHaveAccessibleName(NOM_ANGLAIS);
});
