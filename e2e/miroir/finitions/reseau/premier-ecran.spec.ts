import { expect, test } from '@playwright/test';
import { baseSsr } from '../../../porte-ssr';
import { NUIT } from '../../../palette/nuit';
import { attendreAngular, ORDINATEUR, sansContenu, TELEPHONE } from '../../../vitrine/ouvrir';
import {
  attendreLaScene,
  economiserLesDonnees,
  exigerSansTroisD,
  modulesDeLaTroisD,
  observerLaScene,
} from '../../lieu/scene';
import {
  colonneDuFond,
  couleursDuQuai,
  marcheSousLeMenu,
  retenirLaTroisD,
  textesTropPales,
} from './fond';

const COUCHANT = ['#071022', '#24385a', '#f2a066'];
const LARGE = ['#0a2230', '#3f7180', '#ffdca6'];
const VERT = ['#04110f', '#1c4d49', '#c5e6cf'];

const QUAIS = [
  { chemin: '/', couleurs: COUCHANT },
  { chemin: '/presentation', couleurs: COUCHANT },
  { chemin: '/projets', couleurs: LARGE },
  { chemin: '/projets/atlanticbike', couleurs: LARGE },
  { chemin: '/projets/musaium', couleurs: VERT },
];

test.use({ viewport: ORDINATEUR });

test.beforeEach(({ page }) => sansContenu(page));

for (const { chemin, couleurs } of QUAIS) {
  test(`RES-1 · ${chemin} montre son quai pendant que la 3D arrive`, async ({ page }) => {
    await observerLaScene(page);
    await retenirLaTroisD(page);
    await page.goto(chemin);
    await attendreAngular(page);

    expect(await couleursDuQuai(page)).toEqual(couleurs);
    expect(new Set(await colonneDuFond(page)).size).toBeGreaterThan(2);
    await expect(page.locator('app-lieu[data-scene]')).toHaveCount(0);
    expect(await marcheSousLeMenu(page)).toBeLessThan(6);
  });

  test(`RES-1 · ${chemin} montre le même quai sans JavaScript`, async ({ browser }) => {
    expect(baseSsr, 'le rendu serveur doit être fourni').not.toBe('');
    const contexte = await browser.newContext({ javaScriptEnabled: false, viewport: TELEPHONE });
    const page = await contexte.newPage();
    await page.goto(`${baseSsr}/fr${chemin}`);

    expect(await couleursDuQuai(page)).toEqual(couleurs);
    await contexte.close();
  });
}

test('RES-1 · les couleurs changent avec la page', async ({ page }) => {
  await page.goto('/projets/atlanticbike');
  await attendreAngular(page);
  expect(await couleursDuQuai(page)).toEqual(LARGE);
  await page.locator('nav.asili-nav').getByRole('link', { name: 'Travaux' }).click();
  await page.locator('main a[href$="/projets/musaium"]').first().click();

  await expect(page).toHaveURL(/musaium$/);
  await expect.poll(() => couleursDuQuai(page)).toEqual(VERT);
});

test('RES-1 · la scène prête prend la place du dégradé', async ({ page }) => {
  await observerLaScene(page);
  await page.goto('/presentation');
  await attendreLaScene(page);

  await expect(page.locator('canvas')).toHaveCSS('opacity', '1');
  await expect(page.locator('canvas')).toBeVisible();
});

test('RES-1 · une page hors de la vitrine garde sa nuit unie', async ({ page }) => {
  await page.goto('/login');
  await attendreAngular(page);

  await expect(page.locator('app-lieu')).toBeHidden();
  await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
});

test('RES-1 · à l’impression, pas de quai', async ({ page }) => {
  await page.goto('/presentation');
  await attendreAngular(page);
  await page.emulateMedia({ media: 'print' });

  await expect(page.locator('app-lieu')).toBeHidden();
});

test('RES-1 · économie de données : le quai, jamais le module 3D', async ({ page }) => {
  await observerLaScene(page);
  await economiserLesDonnees(page);
  const modules = modulesDeLaTroisD(page);
  await page.goto('/projets');
  await attendreAngular(page);

  expect(new Set(await colonneDuFond(page)).size).toBeGreaterThan(2);
  await exigerSansTroisD(page, modules);
});

for (const viewport of [ORDINATEUR, TELEPHONE, { width: 320, height: 640 }]) {
  test(`RES-1 · à ${viewport.width} px, tout texte se lit sur le quai`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(viewport);
    const pales: string[] = [];
    for (const chemin of [
      '/',
      '/projets',
      '/projets/schema-atlas',
      '/formations',
      '/presentation',
    ]) {
      await page.goto(chemin);
      await attendreAngular(page);
      await expect(page.locator('app-lieu[data-scene="plate"]')).toBeAttached();
      await page.addStyleTag({ content: '* { transition: none !important; }' });
      const pas = viewport.height * 0.8;
      const fin = chemin === '/' ? pas * 10 : pas;
      for (let y = 0; y < fin; y += pas) {
        await page.evaluate((haut) => scrollTo({ top: haut, behavior: 'instant' }), y);
        pales.push(...(await textesTropPales(page)).map((texte) => `${chemin} ${texte}`));
      }
    }

    expect(pales).toEqual([]);
  });
}
