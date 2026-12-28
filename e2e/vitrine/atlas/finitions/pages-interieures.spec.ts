import { expect, test, type Page } from '@playwright/test';
import { zContactResponseDto } from '../../../../contrat/zod.gen';
import { intercepterApi, servirJson } from '../../../fixtures';
import {
  ETROIT,
  ORDINATEUR,
  TAILLES,
  TELEPHONE,
  debordement,
  ouvrirALaTaille,
  sansAnimationNiContenu,
} from '../../ouvrir';

const allumees = (page: Page) => page.locator('app-etoile-par-reponse [data-allumee="oui"]');
const eteintes = (page: Page) => page.locator('app-etoile-par-reponse [data-allumee="non"]');

const encadres = (page: Page, zone: string): Promise<readonly string[]> =>
  page.getByTestId(zone).evaluate((racine) =>
    [racine, ...racine.querySelectorAll('*')]
      .filter((element) => {
        const { borderTopWidth, borderLeftWidth, borderRightWidth } = getComputedStyle(element);
        return [borderTopWidth, borderLeftWidth, borderRightWidth].every(
          (trait) => trait !== '0px',
        );
      })
      .map(({ tagName, className }) => `${tagName} ${String(className)}`),
  );

const hauteurDuMenu = (page: Page): Promise<number> =>
  page.locator('nav.asili-nav').evaluate((menu) => Math.round(menu.getBoundingClientRect().height));

const repondreSaufAuxConditions = async (page: Page): Promise<void> => {
  await page.locator('#email').fill('visiteur@exemple.fr');
  await page.getByRole('radio', { name: 'Commerce' }).check();
  await page.locator('#firstName').fill('Camille');
  await page.locator('#lastName').fill('Martin');
  await page.locator('#message').fill('Un site pour présenter ma boutique et ses horaires.');
};

sansAnimationNiContenu();

for (const taille of TAILLES) {
  test(`INT-1 · contact à ${taille.width} px : chaque réponse allume son étoile, sept en tout`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/contact', taille);
    await expect(eteintes(page)).toHaveCount(7);

    await page.locator('#besoin').selectOption({ index: 1 });
    await expect(allumees(page)).toHaveCount(1);
    await page.locator('#phone').fill('06 12 34 56 78');
    await page.locator('#email').fill('visiteur');
    await expect(allumees(page)).toHaveCount(1);

    await repondreSaufAuxConditions(page);
    await expect(allumees(page)).toHaveCount(6);
    await page.locator('input[name="terms"]').check();

    await expect(allumees(page)).toHaveCount(7);
    await expect(page.locator('app-etoile-par-reponse')).toContainText('complète');
    expect(await debordement(page)).toBeLessThanOrEqual(0);
  });
}

test('INT-1 · contact : un téléphone mal écrit n annonce pas un envoi possible', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/contact?besoin=creer', ORDINATEUR);
  await repondreSaufAuxConditions(page);
  await page.locator('input[name="terms"]').check();
  await page.locator('#phone').fill('123');

  await expect(allumees(page)).toHaveCount(7);
  await expect(page.locator('app-etoile-par-reponse')).not.toContainText('vous pouvez envoyer');
  await page.locator('#phone').fill('06 12 34 56 78');
  await expect(page.locator('app-etoile-par-reponse')).toContainText('vous pouvez envoyer');
});

test('INT-1 · contact : un message envoyé éteint les étoiles', async ({ page }) => {
  await intercepterApi(page, (route) =>
    servirJson(route, zContactResponseDto, { message: 'ok', httpCode: 201 }),
  );
  await ouvrirALaTaille(page, '/contact?besoin=creer', ORDINATEUR);
  await repondreSaufAuxConditions(page);
  await page.locator('input[name="terms"]').check();
  await page.getByRole('button', { name: 'Envoyer', exact: true }).click();

  await expect(page.getByText('Message envoyé.')).toBeVisible();
  await expect(eteintes(page)).toHaveCount(7);
});

test('INT-1 · contact : une réponse retirée éteint son étoile', async ({ page }) => {
  await ouvrirALaTaille(page, '/contact?besoin=creer', ORDINATEUR);
  await expect(allumees(page)).toHaveCount(1);
  await page.locator('#firstName').fill('Camille');
  await expect(allumees(page)).toHaveCount(2);
  await page.locator('#firstName').fill('');

  await expect(allumees(page)).toHaveCount(1);
});

for (const taille of [...TAILLES, { width: 1024, height: 768 }]) {
  test(`INT-2 · diagnostic à ${taille.width} px : sept étoiles numérotées, aucune boîte`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/growth-audit', taille);
    const points = page.getByTestId('points-du-diagnostic');

    await expect(points.locator('ol > li')).toHaveCount(7);
    await expect(points.locator('svg text')).toHaveText(['1', '2', '3', '4', '5', '6', '7']);
    expect(await encadres(page, 'points-du-diagnostic')).toEqual([]);
    expect(await encadres(page, 'etapes-du-diagnostic')).toEqual([]);
    expect(await debordement(page)).toBeLessThanOrEqual(0);
  });
}

test('INT-3 · accueil : les deux boutons se suivent, le choix de la vue vient après', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/', ORDINATEUR);
  const gestes = await page.locator('.hero-cta a, .hero-cta button').evaluateAll((elements) =>
    elements
      .map((element) => ({
        nom: (element.textContent ?? '').replace('→', '').trim(),
        gauche: element.getBoundingClientRect().left,
        haut: Math.round(element.getBoundingClientRect().top / 40),
      }))
      .sort((un, autre) => un.haut - autre.haut || un.gauche - autre.gauche)
      .map(({ nom }) => nom),
  );

  expect(gestes).toEqual(['Parler de mon site', 'Voir mes réalisations', 'Ciel', 'Liste']);
});

for (const taille of [TELEPHONE, ETROIT]) {
  test(`INT-4 · ${taille.width} px : le menu se réduit quand la page défile, puis revient`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/offer', taille);
    const enHaut = await hauteurDuMenu(page);
    await page.evaluate(() => scrollTo(0, 600));

    await expect.poll(() => hauteurDuMenu(page)).toBeLessThanOrEqual(64);
    const bouton = (await page.locator('.asili-burger').boundingBox())!;
    expect(Math.min(bouton.width, bouton.height)).toBeGreaterThanOrEqual(44);
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(() => hauteurDuMenu(page)).toBe(enHaut);
  });
}

for (const taille of [
  TELEPHONE,
  { width: 768, height: 1024 },
  { width: 1023, height: 900 },
  { width: 1024, height: 900 },
  ORDINATEUR,
]) {
  test(`INT-4 · formation à ${taille.width} px : le repère collé touche le menu`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/formations/prompt-grand-public', taille);
    await page.evaluate(() => scrollTo(0, 500));

    const ecart = async (): Promise<number> => {
      const repere = (await page.locator('app-repere').boundingBox())!;
      return Math.abs(repere.y - (await hauteurDuMenu(page)));
    };

    await expect(page.locator('nav.asili-nav')).toHaveClass(/scrolled/);
    expect(await ecart()).toBeLessThanOrEqual(1);
  });
}
