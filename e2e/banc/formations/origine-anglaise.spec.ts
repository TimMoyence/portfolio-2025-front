import { expect, test } from '@playwright/test';
import { suivreVersLAtelier } from '../../formations/etapes/ouvrir-l-etape';

test.use({
  baseURL: process.env['BANC_URL_FRONT_ANGLAIS'] ?? 'http://localhost:4011',
  locale: 'en-GB',
});

test('le vrai back répond à l’atelier du site anglais, sans erreur de console', async ({
  page,
}) => {
  const erreursDeConsole: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') erreursDeConsole.push(message.text());
  });
  await page.goto('/en/formations/automatiser-avec-ia');

  await suivreVersLAtelier(page);
  await page
    .locator('#atelier-reponse')
    .pressSequentially('I keep a message only if it carries a link and a recent date.', {
      delay: 20,
    });
  const [reponseDuBack] = await Promise.all([
    page.waitForResponse(/\/ateliers\/automatiser-avec-ia\/corrections$/),
    page.getByRole('button', { name: 'Mark my answer' }).click(),
  ]);

  expect(await reponseDuBack.json()).toEqual({ statut: 'indisponible' });
  expect(erreursDeConsole).toEqual([]);
});
