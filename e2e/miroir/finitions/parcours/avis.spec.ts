import { expect, test, type Page } from '@playwright/test';
import { lisible } from '../../vitrine/lecture';
import { ouvrirTim, ouvrirTimEnAnglais } from './page-tim';

const avis = async (page: Page) => {
  const lus = [];
  for (const un of await page.locator('.avis li').all()) {
    lus.push({
      extrait: lisible((await un.locator('q').textContent()) ?? ''),
      signature: lisible(await un.locator('.auteur').innerText()),
    });
  }
  return lus;
};

test('PAR-3 · deux avis, mot pour mot, avec auteur, lien et date', async ({ page }) => {
  await ouvrirTim(page);

  expect(await avis(page)).toEqual([
    {
      extrait:
        'Tim a été irréprochable dans son travail, son sérieux, son engagement, et sa montée en compétence technique.',
      signature: 'Alexandre Fillatre CTO de Geev, mon responsable · avril 2025',
    },
    {
      extrait:
        'Il a cru en moi et m’a offert une opportunité dans un domaine que je ne connaissais pas […]',
      signature: 'Bastien Estrade Ancien collaborateur chez Decathlon · août 2023',
    },
  ]);
  await expect(page.locator('.avis')).not.toContainText('Traduit du français');
});

test('PAR-3 · en anglais, les deux extraits sont traduits et le disent', async ({ page }) => {
  await ouvrirTimEnAnglais(page);
  const lus = await avis(page);

  expect(lus.map(({ signature }) => signature)).toEqual([
    'Alexandre Fillatre CTO of Geev, my manager · April 2025',
    'Bastien Estrade Former team member at Decathlon · August 2023',
  ]);
  for (const { extrait } of lus) expect(extrait).not.toMatch(/\b(son|dans|une|que)\b/);
  await expect(page.locator('.avis')).toContainText('Translated from French');
});
