import { expect, test, type Page } from '@playwright/test';
import { attendreAngular } from '../../ouvrir';
import {
  LE_VOILIER,
  arriver,
  creer,
  dessin,
  fenetre,
  lienAffiche,
  ouvrirLaFenetre,
  titreDuDessin,
  traits,
} from './visiteur';

const PARTAGEE = 'Constellation partagée par un visiteur';
const TRACES_DU_DESSIN = /Voilier|constellation=|03071221|TGUgVm9pbGllcg/;

function ecouterLesRequetes(page: Page): () => Promise<readonly string[]> {
  const requetes: Promise<string>[] = [];
  page.on('request', (requete) =>
    requetes.push(
      requete
        .allHeaders()
        .catch(() => requete.headers())
        .then((entetes) =>
          [requete.url(), requete.postData() ?? '', JSON.stringify(entetes)].join('\n'),
        ),
    ),
  );
  return async () => {
    const lues = await Promise.all(requetes);
    expect(lues.length).toBeGreaterThan(0);
    return lues.filter((requete) => TRACES_DU_DESSIN.test(requete));
  };
}

const gardeSurLePoste = (page: Page): Promise<string> =>
  page.evaluate(async () =>
    JSON.stringify([
      { ...localStorage },
      { ...sessionStorage },
      document.cookie,
      (await indexedDB.databases()).map(({ name }) => name),
    ]),
  );

test.describe('MIE-2 · le lien rouvre la même constellation', () => {
  test('MIE-2 · créée ici, rouverte ailleurs à une autre largeur : mêmes étoiles, mêmes traits', async ({
    page,
    browser,
  }) => {
    await ouvrirLaFenetre(page);
    await creer(page, [3, 7, 12, 21], 'Le Voilier');
    const lien = await lienAffiche(page).inputValue();
    expect(lien.endsWith(LE_VOILIER)).toBe(true);

    const ailleurs = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const autre = await ailleurs.newPage();
    await arriver(autre, new URL(lien).hash);

    await expect(titreDuDessin(autre, 'Le Voilier')).toBeVisible();
    await expect(fenetre(autre)).toContainText(PARTAGEE);
    await expect(dessin(autre)).toBeVisible();
    expect(await traits(autre)).toBe(await traits(page));
    await ailleurs.close();
  });

  test('MIE-2 · lien collé dans un onglet déjà sur l accueil : le dessin s ouvre', async ({
    page,
  }) => {
    await arriver(page);
    await page.evaluate((fragment) => {
      location.href = fragment;
    }, LE_VOILIER);

    await expect(titreDuDessin(page, 'Le Voilier')).toBeVisible();
    await expect(fenetre(page)).toContainText(PARTAGEE);
  });

  test('MIE-2 · un second lien collé remplace le premier', async ({ page }) => {
    await arriver(page, LE_VOILIER);
    await expect(titreDuDessin(page, 'Le Voilier')).toBeVisible();
    await page.evaluate(
      (fragment) => {
        location.href = fragment;
      },
      `#constellation=1.000102.${Buffer.from('Nord').toString('base64url')}`,
    );

    await expect(titreDuDessin(page, 'Nord')).toBeVisible();
    await expect(fenetre(page)).toHaveCount(1);
  });

  test('MIE-2 · créer puis ouvrir : aucune requête ni aucun stockage ne porte le dessin', async ({
    page,
  }) => {
    const requetesQuiParlent = ecouterLesRequetes(page);
    await ouvrirLaFenetre(page);
    await creer(page, [3, 7, 12, 21], 'Le Voilier');
    await expect(titreDuDessin(page, 'Le Voilier')).toBeVisible();
    expect(await gardeSurLePoste(page)).not.toMatch(TRACES_DU_DESSIN);

    await page.goto('about:blank');
    await arriver(page, LE_VOILIER);
    await expect(titreDuDessin(page, 'Le Voilier')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('main a[href$="/presentation"]').first().click();
    await page.waitForURL(/\/presentation$/);

    expect(await requetesQuiParlent()).toEqual([]);
    expect(await gardeSurLePoste(page)).not.toMatch(TRACES_DU_DESSIN);
  });

  test('MIE-2 · depuis un dessin reçu, « Dessiner la mienne » repart d un ciel vide', async ({
    page,
  }) => {
    await arriver(page, LE_VOILIER);
    await attendreAngular(page);
    await fenetre(page).getByRole('button', { name: 'Dessiner la mienne' }).click();

    await expect(fenetre(page).getByRole('button', { name: /^Étoile \d+$/ })).toHaveCount(40);
    await expect(fenetre(page).locator('button[aria-pressed="true"]')).toHaveCount(0);
    await expect(fenetre(page)).not.toContainText(PARTAGEE);
  });
});
