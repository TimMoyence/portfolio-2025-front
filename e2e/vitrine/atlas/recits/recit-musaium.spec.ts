import { expect, test, type Page } from '@playwright/test';
import { demonstration, ouvrirLaDemo, resultat, type Langue } from './demonstration';

const bouton = (page: Page, nom: string) =>
  demonstration(page).getByRole('button', { name: nom, exact: true });

async function exigerLExplication(
  page: Page,
  attendu: { readonly oeuvre: string; readonly langue: Langue; readonly extrait: string },
): Promise<void> {
  const explication = resultat(page).locator('[lang]');
  await expect(explication).toHaveAttribute('lang', attendu.langue);
  await expect(explication).toContainText(attendu.extrait);
  await expect(bouton(page, attendu.oeuvre)).toHaveAttribute('aria-pressed', 'true');
  await expect(bouton(page, attendu.langue === 'fr' ? 'Français' : 'English')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(demonstration(page).locator('[aria-pressed="true"]')).toHaveCount(2);
}

test.describe('RCT-1 · l œuvre expliquée dans la langue choisie', () => {
  test('RCT-1 · page française : Vénus de Milo en français, puis chaque choix ne change que lui', async ({
    page,
  }) => {
    await ouvrirLaDemo(page, 'musaium');
    await exigerLExplication(page, {
      oeuvre: 'Vénus de Milo',
      langue: 'fr',
      extrait: 'retrouvée en 1820',
    });

    await bouton(page, 'English').click();
    await exigerLExplication(page, {
      oeuvre: 'Vénus de Milo',
      langue: 'en',
      extrait: 'found in 1820',
    });

    await bouton(page, 'Victoire de Samothrace').click();
    await exigerLExplication(page, {
      oeuvre: 'Victoire de Samothrace',
      langue: 'en',
      extrait: 'prow of a ship',
    });
  });

  test('RCT-1 · page anglaise : départ en anglais, la Victoire de Samothrace s explique en français', async ({
    page,
  }) => {
    await ouvrirLaDemo(page, 'musaium', 'en');
    await exigerLExplication(page, {
      oeuvre: 'Venus de Milo',
      langue: 'en',
      extrait: 'found in 1820',
    });

    await bouton(page, 'Winged Victory of Samothrace').click();
    await bouton(page, 'Français').click();
    await exigerLExplication(page, {
      oeuvre: 'Winged Victory of Samothrace',
      langue: 'fr',
      extrait: 'proue d’un navire',
    });
  });
});
