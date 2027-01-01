import { expect, test, type Page } from '@playwright/test';
import { SLUGS_DES_REALISATIONS } from '../../../../src/testing/fixtures/slugs-des-realisations';
import { laisserPasser } from '../../../miroir/lieu/scene';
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

const PAGES_DE_VENTE = ['/', '/offer', '/projets', '/presentation'];

const grandsVides = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => {
    const porteDuTexte = (element: Element): boolean =>
      [...element.childNodes].some(
        ({ nodeType, textContent }) => nodeType === Node.TEXT_NODE && textContent?.trim(),
      );
    const boites = [...document.querySelectorAll('.papier *')]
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

const suivante = (page: Page) => page.getByRole('link', { name: /^Projet suivant/ });

const exigerSansFocus = async (page: Page, nom: string): Promise<void> => {
  await expect(titreDeLaFiche(page, nom)).toBeVisible();
  await attendreAngular(page);
  await laisserPasser(page, 300);
  await expect(titreDeLaFiche(page, nom)).not.toBeFocused();
};

sansAnimationNiContenu();

for (const chemin of PAGES_DE_VENTE) {
  test(`RYT-1 · au téléphone, ${chemin} n a aucun vide de plus de 150 px`, async ({ page }) => {
    await ouvrirALaTaille(page, chemin, TELEPHONE);

    expect(await grandsVides(page)).toEqual([]);
  });

  test(`RYT-3 · ${chemin} ne déborde pas sur un téléphone étroit`, async ({ page }) => {
    await ouvrirALaTaille(page, chemin, { width: 320, height: 640 });
    expect(await debordement(page)).toBeLessThanOrEqual(0);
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
