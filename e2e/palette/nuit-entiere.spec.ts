import { expect, test, type Locator, type Page } from '@playwright/test';
import { zContactResponseDto } from '../../contrat/zod.gen';
import { rapportDeContraste } from '../../src/testing/rendu/contraste';
import { contrastesInsuffisants } from '../../src/testing/texte/contrastes-insuffisants';
import { intercepterApi, servirJson, servirSansContenu } from '../fixtures';
import { FICHES_DES_PROJETS, ouvrirEtParcourir } from '../vitrine/sondes-de-style';
import { attendreAngular, ouvrirLeTiroirDeplie, sansContenu } from '../vitrine/ouvrir';
import { BLANC_FROID } from './blanc-froid';
import {
  NUIT,
  defilerA,
  fondsAuBordGauche,
  ouvrirLeMenuFormation,
  revenirAlAccueil,
  servirLaSession,
} from './nuit';

const PAGES_DE_NUIT = [
  '/',
  '/projets',
  ...FICHES_DES_PROJETS,
  '/offer',
  '/presentation',
  '/contact',
  '/growth-audit',
  '/une-adresse-inconnue',
];

const PAGES_IMPRIMEES = [
  ...PAGES_DE_NUIT.filter((page) => !FICHES_DES_PROJETS.slice(1).includes(page)),
  '/login',
  '/formations',
  '/formations/prompt-grand-public',
  '/articles',
];

const PAPIER = 'rgb(255, 255, 255)';
const BLOCS_DE_NUIT = 'nav.asili-nav, .hero, .cta, .ai-method, .diagnostic, footer';

const textesFaibles = (page: Page): Promise<readonly string[]> =>
  page.locator('app-root').evaluate(contrastesInsuffisants);

const textesBlancs = (page: Page): Promise<readonly string[]> =>
  page.locator('app-root').evaluate((racine, blanc) => {
    const visibles = [...racine.querySelectorAll('*')].filter(
      (element) =>
        element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
        [...element.childNodes].some(
          ({ nodeType, textContent }) => nodeType === Node.TEXT_NODE && textContent?.trim(),
        ),
    );
    return visibles
      .filter((element) => getComputedStyle(element).color === blanc)
      .map((element) => element.textContent?.trim() ?? '');
  }, PAPIER);

const exigerDeLEncre = async (page: Page): Promise<void> => {
  expect(await textesFaibles(page)).toEqual([]);
  expect(await textesBlancs(page)).toEqual([]);
};

const hauteurs = (page: Page): Promise<readonly number[]> =>
  page.evaluate(() => {
    const bas = document.documentElement.scrollHeight - innerHeight;
    return [0, Math.round(bas / 2), bas];
  });

const ouvrirDansLaNuit = async (page: Page, chemin: string): Promise<void> => {
  await sansContenu(page);
  await ouvrirEtParcourir(page, chemin);
  await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
};

const exigerFonceSurClair = async (panneau: Locator): Promise<void> => {
  await expect(panneau).toHaveCSS('background-color', BLANC_FROID);
  expect(await panneau.evaluate(contrastesInsuffisants)).toEqual([]);
};

const envoyerVide = async (page: Page): Promise<void> => {
  await attendreAngular(page);
  await page.locator('main form button[type="submit"]').click();
  await expect(page.locator('main form [id$="-erreur"]')).toHaveCount(7);
};

const remplir = async (page: Page): Promise<void> => {
  await attendreAngular(page);
  await page.locator('#besoin').selectOption({ index: 1 });
  await page.locator('input[name="role"]').first().check();
  await page.locator('#firstName').fill('Camille');
  await page.locator('#lastName').fill('Exemple');
  await page.locator('#email').fill('camille@exemple.test');
  await page.locator('#phone').fill('0600000000');
  await page.locator('#message').fill('Je voudrais un site pour mon atelier de poterie.');
  await page.locator('input[name="terms"]').check();
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe("NTE-1 · la nuit jusqu'au pied de page", () => {
  for (const chemin of PAGES_DE_NUIT) {
    test(`NTE-1 · ${chemin} : la nuit en haut, au milieu et en bas, chaque texte se lit`, async ({
      page,
    }) => {
      await ouvrirDansLaNuit(page, chemin);

      for (const y of await hauteurs(page)) {
        await defilerA(page, y);
        expect(await fondsAuBordGauche(page, 700), `${y} px`).toEqual([NUIT]);
        expect(await page.locator('nav.asili-nav').evaluate(contrastesInsuffisants)).toEqual([]);
        await expect
          .poll(async () =>
            rapportDeContraste(
              await page
                .locator('.asili-nav .asili-logo__name')
                .first()
                .evaluate((nom) => getComputedStyle(nom).color),
              NUIT,
            ),
          )
          .toBeGreaterThanOrEqual(4.5);
      }
      expect(await textesFaibles(page)).toEqual([]);
    });
  }

  test('NTE-1 · /contact envoyé vide : les sept erreurs se lisent', async ({ page }) => {
    await ouvrirDansLaNuit(page, '/contact');
    await envoyerVide(page);

    await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
    expect(await page.locator('main form').evaluate(contrastesInsuffisants)).toEqual([]);
  });

  test('NTE-1 · /contact envoyé : la confirmation se lit', async ({ page }) => {
    await intercepterApi(page, (route, chemin) =>
      chemin.includes('contact')
        ? servirJson(route, zContactResponseDto, { message: 'ok', httpCode: 201 }, 201)
        : servirSansContenu(route),
    );
    await ouvrirEtParcourir(page, '/contact');
    await remplir(page);
    await page.locator('main form button[type="submit"]').click();
    const confirmation = page.locator('main form [role="status"]');
    await expect(confirmation).toBeVisible();

    await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
    expect(await confirmation.evaluate(contrastesInsuffisants)).toEqual([]);
  });

  test('NTE-1 · /contact, « Votre besoin » : chaque option se lit sur le fond de la liste', async ({
    page,
  }) => {
    await ouvrirDansLaNuit(page, '/contact');
    const options = await page.locator('#besoin option:not([disabled])').evaluateAll((elements) =>
      elements.map((option) => {
        const { color, backgroundColor } = getComputedStyle(option);
        return { color, backgroundColor };
      }),
    );

    await expect(page.locator('html')).toHaveCSS('background-color', NUIT);
    expect(options.length).toBeGreaterThan(0);
    for (const { color, backgroundColor } of options) {
      expect(backgroundColor).toMatch(/^rgb\(/);
      expect(rapportDeContraste(color, backgroundColor)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('NTE-1 · sous la tête, menu Formation ouvert : le panneau reste foncé sur clair', async ({
    page,
  }) => {
    await ouvrirDansLaNuit(page, '/');
    await defilerA(page, 2000);
    const panneau = await ouvrirLeMenuFormation(page);

    expect(await fondsAuBordGauche(page, 700)).toEqual([NUIT]);
    await exigerFonceSurClair(panneau);
  });

  test('NTE-1 · sur un téléphone, sous la tête, tiroir ouvert : clair sur la nuit', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await ouvrirDansLaNuit(page, '/');
    await defilerA(page, 2000);
    expect(await fondsAuBordGauche(page, 800)).toEqual([NUIT]);
    await ouvrirLeTiroirDeplie(page);

    await expect(page.locator('.asili-drawer')).toHaveCSS('background-color', NUIT);
    expect(await page.locator('.asili-drawer').evaluate(contrastesInsuffisants)).toEqual([]);
  });

  test('NTE-1 · / imprimé, session ouverte : les initiales du compte ne sont pas blanches', async ({
    page,
  }) => {
    await servirLaSession(page, true);
    await page.goto('/profil');
    await expect(page.locator('.pf-avatar')).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    await exigerDeLEncre(page);

    await revenirAlAccueil(page);
    await expect(page.locator('.asili-nav .asili-avatar')).toBeVisible();
    await exigerDeLEncre(page);
  });

  test('NTE-1 · /contact imprimé, « Envoyer » survolé : le libellé se lit', async ({ page }) => {
    await ouvrirDansLaNuit(page, '/contact');
    const envoyer = page.locator('main form button[type="submit"]');
    await envoyer.hover();
    await page.emulateMedia({ media: 'print' });

    await expect(envoyer).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await exigerDeLEncre(page);
  });

  for (const chemin of PAGES_IMPRIMEES) {
    test(`NTE-1 · ${chemin} imprimé : texte foncé sur papier blanc, sans étoile`, async ({
      page,
    }) => {
      await ouvrirDansLaNuit(page, chemin);
      await page.emulateMedia({ media: 'print' });

      await expect(page.locator('html')).toHaveCSS('background-color', PAPIER);
      const fonds = await page
        .locator(BLOCS_DE_NUIT)
        .evaluateAll((blocs) => blocs.map((bloc) => getComputedStyle(bloc).backgroundColor));
      expect(fonds.filter((fond) => ![PAPIER, 'rgba(0, 0, 0, 0)'].includes(fond))).toEqual([]);
      await exigerDeLEncre(page);
      for (const toile of await page.locator('canvas').all()) await expect(toile).toBeHidden();
    });
  }
});
