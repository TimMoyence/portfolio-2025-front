import { expect, test, type Page } from '@playwright/test';
import { DEROULE, installerLePupitre, ouvrirLePupitre } from '../../palette/pupitre';

const PORTABLE = { width: 1440, height: 813 };

const TOUJOURS_SOUS_LES_YEUX = [
  'presentateur-code',
  'presentateur-participants',
  'presentateur-titre',
  'presentateur-statut',
  'presentateur-precedent',
  'presentateur-ecran',
  'presentateur-suivant',
  'presentateur-rythme',
  'presentateur-plein-ecran',
  'presentateur-livret',
  'presentateur-slider',
  'presentateur-projeter-resultats',
  'cours-cadre',
  'presentateur-questions-reveler',
  'presentateur-cloturer',
] as const;

const NOTES_LONGUES = Array.from(
  { length: 60 },
  (_, rang) => `Étape ${rang + 1} : laisser voter, puis demander à deux élèves de justifier.`,
).join('\n');

const [PREMIER, ...SUIVANTS] = DEROULE.ecrans;

async function exigerUnSeulEcran(page: Page): Promise<void> {
  for (const repere of TOUJOURS_SOUS_LES_YEUX) {
    await expect(page.getByTestId(repere), repere).toBeInViewport({ ratio: 0.99 });
  }
  expect(
    await page.evaluate(() => {
      const { scrollHeight, clientHeight, scrollWidth, clientWidth } = document.documentElement;
      return { enHauteur: scrollHeight - clientHeight, enLargeur: scrollWidth - clientWidth };
    }),
  ).toEqual({ enHauteur: 0, enLargeur: 0 });
}

test.describe('FMT-1 · un seul écran', () => {
  test.beforeEach(({ page }) => page.setViewportSize(PORTABLE));

  test('montre tout le pupitre sans défiler, sans menu, pied de page ni newsletter', async ({
    page,
  }) => {
    await installerLePupitre(page);
    await ouvrirLePupitre(page);

    await exigerUnSeulEcran(page);
    await expect(page.getByTestId('presentateur-notes')).toBeInViewport({ ratio: 0.99 });
    await expect(page.getByTestId('presentateur-question')).toBeInViewport();
    await expect(page.locator('app-navbar, app-footer, app-newsletter-form')).toHaveCount(0);
  });

  test('fait défiler les notes longues dans leur seul panneau', async ({ page }) => {
    await installerLePupitre(page, {
      deroule: { ...DEROULE, ecrans: [{ ...PREMIER, notes: NOTES_LONGUES }, ...SUIVANTS] },
    });
    await ouvrirLePupitre(page);
    const notes = page.getByTestId('presentateur-notes');

    await exigerUnSeulEcran(page);
    await expect(page.getByTestId('presentateur-question')).toBeInViewport();
    expect(
      await notes.evaluate((panneau) => panneau.scrollHeight - panneau.clientHeight),
    ).toBeGreaterThan(0);

    await notes.hover();
    await page.mouse.wheel(0, 300);

    await expect.poll(() => notes.evaluate((panneau) => panneau.scrollTop)).toBeGreaterThan(0);
    await exigerUnSeulEcran(page);
  });

  test('garde « Démarrer la séance » sous les yeux avant le départ', async ({ page }) => {
    await installerLePupitre(page, { etat: { etat: 'attente' } });
    await ouvrirLePupitre(page);

    await expect(page.getByTestId('presentateur-demarrer')).toBeInViewport({ ratio: 0.99 });
    await exigerUnSeulEcran(page);
  });

  for (const width of [901, 940, 948, 949]) {
    test(`garde ses commandes dans une fenêtre de ${width} pixels`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await installerLePupitre(page);
      await ouvrirLePupitre(page);

      await page.getByTestId('presentateur-projeter-resultats').click({ timeout: 5_000 });

      const apercu = await page.getByTestId('cours-cadre').first().boundingBox();
      expect(apercu?.height).toBeGreaterThan(150);
    });
  }

  test('ramène au site par un lien', async ({ page }) => {
    await installerLePupitre(page);
    await ouvrirLePupitre(page);

    await page.getByRole('link', { name: 'Retour au site' }).click();

    await expect(page).toHaveURL('/');
    await expect(page.locator('app-navbar header, app-navbar nav').first()).toBeVisible();
  });
});
