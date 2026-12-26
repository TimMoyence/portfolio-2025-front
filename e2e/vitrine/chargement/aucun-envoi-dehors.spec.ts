import { expect, type Page } from '@playwright/test';
import { test } from '../../taille-du-texte/navigateur-regle';

const exigerLePosteSeul = async (page: Page): Promise<void> => {
  await page.goto('/contact');

  const joindre = (adresse: string): Promise<string> =>
    page.evaluate(
      (cible) =>
        fetch(cible, { mode: 'no-cors' }).then(
          () => 'joint',
          () => 'injoignable',
        ),
      adresse,
    );

  expect(await joindre('https://example.com/')).toBe('injoignable');
  expect(await joindre('/contact')).toBe('joint');
};

test('une page testée ne joint aucun serveur hors du poste', async ({ page }) => {
  await exigerLePosteSeul(page);
  expect(page.url()).toContain('localhost');
});

test('une page à la police agrandie non plus', async ({ enTexteDe }) => {
  expect(
    await enTexteDe(24, async (page) => {
      await exigerLePosteSeul(page);
      return page.url();
    }),
  ).toContain('localhost');
});
