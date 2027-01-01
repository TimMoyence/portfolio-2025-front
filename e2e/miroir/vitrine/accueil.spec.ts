import { expect, test } from '@playwright/test';
import { intercepterApi, servirRefus } from '../../fixtures';
import { attendreAngular } from '../../vitrine/ouvrir';
import {
  edition,
  exigerLaLectureClaire,
  montantsDe,
  ouvrirAvecLeJournal,
  textesDe,
} from './lecture';

const PRIX = /^à partir de 1\s500\s€\sHT.*3\sà\s4\ssemaines/i;

const CHAPITRES: readonly (string | RegExp)[] = [
  'Le reflet exact de votre métier.',
  'AtlanticBike',
  'Maria Naumenko',
  'Gestion de chais',
  'Musaium',
  'J’enseigne aussi. Essayez.',
  'Et sous la surface',
  'Un site qui ne dit rien ne vous rapporte rien.',
  PRIX,
  'Vos questions, avant de vous lancer.',
  'J’écoute d’abord. Ensuite je dessine, j’écris et je développe.',
  'Un agent tient trente heures',
  'La prochaine place est libre.',
];

const QUATRE_PROJETS = ['atlanticbike', 'maria-naumenko', 'gestion-de-chais', 'musaium'];

const HIER = edition('2026-12-30', 'Un agent tient trente heures');

test.describe('ACC-1 · l’accueil se parcourt comme un récit', () => {
  test('ACC-1 · les chapitres se suivent, du reflet au nom sur l’eau', async ({ page }) => {
    await ouvrirAvecLeJournal(page, '/', HIER);
    const titres = page.locator('main :is(h1, h2)');
    await expect(titres).toHaveCount(CHAPITRES.length);
    await expect(titres.nth(-2)).toHaveText('Un agent tient trente heures');

    const lus = await textesDe(titres);
    for (const [rang, attendu] of CHAPITRES.entries()) {
      if (typeof attendu === 'string') expect(lus[rang]).toBe(attendu);
      else expect(lus[rang]).toMatch(attendu);
    }
    await exigerLaLectureClaire(page);
  });

  test('ACC-1 · les quatre projets mènent chacun à leur fiche', async ({ page }) => {
    await ouvrirAvecLeJournal(page, '/', HIER);
    const liens = page.locator('main [data-chapitre] a[href*="/projets/"]');
    await expect(liens).toHaveCount(QUATRE_PROJETS.length);

    expect(
      await liens.evaluateAll((tous) =>
        tous.map((lien) => lien.getAttribute('href')?.split('/').at(-1)),
      ),
    ).toEqual(QUATRE_PROJETS);
  });

  test('ACC-1 · le prix de l’accueil est celui de l’offre', async ({ page }) => {
    await ouvrirAvecLeJournal(page, '/', HIER);
    await expect(page.locator('main h2').filter({ hasText: PRIX })).toHaveCount(1);
    const surLAccueil = await montantsDe(page.locator('main'));
    await page.goto('/offer');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    expect(surLAccueil).toEqual([1500]);
    expect(await montantsDe(page.locator('main'))).toEqual(surLAccueil);
  });

  test('ACC-1 · l’édition d’hier se présente avec sa date, jamais « ce matin »', async ({
    page,
  }) => {
    await ouvrirAvecLeJournal(page, '/', HIER);
    const journal = page.getByTestId('derniere-edition');

    await expect(journal.getByRole('link')).toHaveAttribute(
      'href',
      /\/articles\/morning-brief-2026-12-30$/,
    );
    await expect(journal).toContainText('30 décembre 2026');
    await expect(journal.locator('time')).toHaveAttribute('datetime', '2026-12-30T05:15:00.000Z');
    await expect(journal).not.toContainText(/ce matin/i);
  });

  for (const [cas, traiter] of [
    ['aucune édition', null],
    ['journal en panne', 503],
  ] as const) {
    test(`ACC-1 · ${cas} : un seul lien vers le journal`, async ({ page }) => {
      if (traiter === null) await ouvrirAvecLeJournal(page, '/');
      else {
        await intercepterApi(page, (route) =>
          servirRefus(route, traiter, { message: 'indisponible' }),
        );
        await page.goto('/');
        await attendreAngular(page);
      }
      const journal = page.getByTestId('derniere-edition');

      await expect(journal.getByRole('link')).toHaveCount(1);
      await expect(journal.getByRole('link')).toHaveAttribute('href', /\/articles$/);
    });
  }

  test('ACC-1 · le HTML servi ne fige aucune édition', async ({ page, request }) => {
    await ouvrirAvecLeJournal(page, '/', HIER);
    await expect(page.getByTestId('derniere-edition')).toBeVisible();
    const servi = await (await request.get('/')).text();

    expect(servi).not.toContain('/articles/morning-brief-');
  });
});
