import { expect, test, type Page } from '@playwright/test';
import { demonstration, leResultatEst, ouvrirLaDemo, saisir } from './demonstration';

async function taper(page: Page, touches: readonly string[]): Promise<void> {
  for (const touche of touches) await page.keyboard.press(touche);
}

test.describe('RCT-4 · les dates se corrigent au clavier', () => {
  test.use({ timezoneId: 'Europe/Paris' });

  test.beforeEach(async ({ page }) => {
    await ouvrirLaDemo(page, 'atlanticbike');
  });

  test('RCT-4 · effacer un seul segment garde les deux autres', async ({ page }) => {
    await saisir(page, { Début: '2027-07-07' });
    const debut = demonstration(page).getByLabel('Début');
    await debut.focus();
    await taper(page, ['Backspace']);
    await expect(leResultatEst(page, 'Choisissez une date de début et une date de fin.')).toPass({
      timeout: 5000,
    });

    await taper(page, ['0', '7']);

    await expect(debut).toHaveValue('2027-07-07');
    await expect(leResultatEst(page, { Durée: '8 jours', Total: '240 €' })).toPass({
      timeout: 5000,
    });
  });

  test('RCT-4 · une année à cinq chiffres compte encore des jours entiers', async ({ page }) => {
    await saisir(page, { Début: '9999-12-31' });
    await demonstration(page).getByLabel('Fin').fill('10000-01-01');

    await expect(leResultatEst(page, { Durée: '2 jours', Total: '60 €' })).toPass({
      timeout: 5000,
    });
  });
});

test.describe('RCT-4 · la grille en mouvement réduit', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('RCT-4 · les points changent sans transition', async ({ page }) => {
    await ouvrirLaDemo(page, 'atlanticbike');

    await expect(demonstration(page).locator('circle').first()).toHaveCSS(
      'transition-duration',
      '0s',
    );
  });
});
