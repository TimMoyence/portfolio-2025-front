import { expect, test, type Page } from '@playwright/test';
import { SLUGS_DES_REALISATIONS } from '../../../../src/testing/fixtures/slugs-des-realisations';
import {
  ORDINATEUR,
  TELEPHONE,
  attendreAngular,
  debordement,
  ouvrirALaTaille,
  sansAnimationNiContenu,
} from '../../ouvrir';

const titreDeLaFiche = (page: Page, nom: string) =>
  page.getByRole('heading', { level: 1, name: nom, exact: true });

const attendreEncore = async (page: Page, millisecondes: number): Promise<void> => {
  const fin = await page.evaluate((duree) => performance.now() + duree, millisecondes);
  await page.waitForFunction((instant) => performance.now() > instant, fin);
};

const PAGES_DE_VENTE = ['/', '/offer', '/projets', '/presentation'];

const hauteurDe = async (page: Page, selecteur: string): Promise<number> =>
  Math.round((await page.locator(selecteur).first().boundingBox())!.height);

const grandsVides = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => {
    const porteDuTexte = (element: Element): boolean =>
      [...element.childNodes].some(
        ({ nodeType, textContent }) => nodeType === Node.TEXT_NODE && textContent?.trim(),
      );
    const boites = [...document.querySelectorAll(':is(main, footer) *')]
      .filter((element) => element.matches('img, input') || porteDuTexte(element))
      .map((element) => element.getBoundingClientRect())
      .filter(({ width, height }) => width > 0 && height > 0)
      .sort((a, b) => a.top - b.top);
    let bas = boites[0].bottom;
    return boites.flatMap(({ top, bottom }) => {
      const vide = Math.round(top - bas);
      const debut = Math.round(bas);
      bas = Math.max(bas, bottom);
      return vide > 150 ? [`${vide} px à ${debut}`] : [];
    });
  });

const plusGrandIntertitre = (page: Page): Promise<number> =>
  page
    .locator('main h2')
    .evaluateAll((titres) =>
      Math.max(...titres.map((titre) => parseFloat(getComputedStyle(titre).fontSize))),
    );

const suivante = (page: Page) => page.getByRole('link', { name: /^Projet suivant/ });

const exigerSansFocus = async (page: Page, nom: string): Promise<void> => {
  await expect(titreDeLaFiche(page, nom)).toBeVisible();
  await attendreAngular(page);
  await attendreEncore(page, 300);
  await expect(titreDeLaFiche(page, nom)).not.toBeFocused();
};

sansAnimationNiContenu();

for (const chemin of PAGES_DE_VENTE) {
  test(`RYT-1 · au téléphone, ${chemin} n a aucun vide de plus de 150 px`, async ({ page }) => {
    await ouvrirALaTaille(page, chemin, TELEPHONE);

    expect(await grandsVides(page)).toEqual([]);
  });

  test(`RYT-3 · ${chemin} dit une phrase en très grand sur ordinateur, sans déborder au téléphone`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, chemin, ORDINATEUR);
    expect(await plusGrandIntertitre(page)).toBeGreaterThanOrEqual(104);

    await ouvrirALaTaille(page, chemin, { width: 320, height: 640 });
    expect(await debordement(page)).toBeLessThanOrEqual(0);
  });
}

const CIEL_LE_PLUS_HAUT = '2026-12-25T12:00:00Z';

test('RYT-1 · au téléphone, l accueil et le pied de page raccourcissent', async ({ page }) => {
  await page.clock.setFixedTime(CIEL_LE_PLUS_HAUT);
  await ouvrirALaTaille(page, '/', TELEPHONE);

  expect(await hauteurDe(page, 'footer')).toBeLessThanOrEqual(900);
  expect(await hauteurDe(page, 'body')).toBeLessThanOrEqual(10_000);
});

for (const [chemin, etapes] of [
  ['/', 5],
  ['/projets', 4],
] as const) {
  test(`RYT-2 · au téléphone, les étapes de ${chemin} se lisent à côté de leur numéro`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, chemin, TELEPHONE);
    const places = await page.locator('.method-steps .step').evaluateAll((elements) =>
      elements.map((element) => {
        const numero = element.querySelector('.num')!.getBoundingClientRect();
        const textes = [...element.querySelectorAll('h3, p, span')].map(
          (texte) => texte.getBoundingClientRect().left,
        );
        return Math.min(...textes) >= numero.right + 8;
      }),
    );

    expect(places).toEqual(Array.from({ length: etapes }, () => true));
  });
}

test('RYT-4 · de fiche en fiche, le projet suivant fait le tour des réalisations', async ({
  page,
}) => {
  await ouvrirALaTaille(page, `/projets/${SLUGS_DES_REALISATIONS[0]}`, ORDINATEUR);
  const vues: string[] = [];
  for (const slug of SLUGS_DES_REALISATIONS) {
    await expect(page).toHaveURL(new RegExp('/projets/[a-z-]+$'));
    vues.push(new URL(page.url()).pathname);
    const cible = (await suivante(page).getAttribute('href'))!;
    expect(cible, slug).not.toBe(new URL(page.url()).pathname);
    await suivante(page).click();
    await expect(page).toHaveURL((url) => url.pathname.endsWith(cible));
  }

  expect(vues).toEqual(SLUGS_DES_REALISATIONS.map((slug) => `/projets/${slug}`));
  expect(new URL(page.url()).pathname).toBe(vues[0]);
});

test('RYT-4 · au clavier, la fiche suivante s ouvre en haut, son titre annoncé', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/projets/musaium', TELEPHONE);
  await suivante(page).focus();
  await page.keyboard.press('Enter');

  await expect(page).not.toHaveURL(/musaium$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test('RYT-4 · fiche suivante rechargée, ou retrouvée par l historique : focus non déplacé', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/projets/maria-naumenko', ORDINATEUR);
  for (const nom of ['Musaium', 'Gestion de chais']) {
    await suivante(page).click();
    await expect(titreDeLaFiche(page, nom)).toBeFocused();
  }

  await page.goBack();
  await exigerSansFocus(page, 'Musaium');
  await page.goForward();
  await exigerSansFocus(page, 'Gestion de chais');
  await page.reload();
  await exigerSansFocus(page, 'Gestion de chais');
});
