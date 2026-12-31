import { expect, test, type Page } from '@playwright/test';
import { zArticleListResponseDto } from '../../../contrat/zod.gen';
import type { ArticleListResponse } from '../../../src/app/core/models/article.model';
import { intercepterApi, servirJson, servirRefus, servirSansContenu } from '../../fixtures';
import { attendreAngular } from '../../vitrine/ouvrir';
import { edition, exigerLaLectureClaire, textesDe } from '../vitrine/lecture';

const jour = (rang: number): string => `2026-12-${String(31 - rang).padStart(2, '0')}`;

const editions = (debut: number, combien: number): ArticleListResponse['items'] =>
  Array.from({ length: combien }, (_, rang) =>
    edition(jour(debut + rang), `Édition du ${jour(debut + rang)}`),
  );

type Reponse = ArticleListResponse | 'panne';

const ouvrirLeJournal = async (
  page: Page,
  premiere: Reponse,
  suite: Reponse = 'panne',
): Promise<void> => {
  await intercepterApi(page, async (route, chemin) => {
    if (!chemin.endsWith('/articles')) {
      await servirSansContenu(route);
      return;
    }
    const reponse = new URL(route.request().url()).searchParams.has('cursor') ? suite : premiere;
    await (reponse === 'panne'
      ? servirRefus(route, 503, { title: 'Service Unavailable', status: 503 })
      : servirJson(route, zArticleListResponseDto, reponse));
  });
  await page.goto('/articles');
  await attendreAngular(page);
  await exigerLaLectureClaire(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Journal');
};

const precedentes = (page: Page): Promise<readonly string[]> =>
  textesDe(page.getByTestId('edition-precedente').getByRole('heading', { level: 3 }));

const bouton = (page: Page): ReturnType<Page['getByTestId']> =>
  page.getByTestId('articles-load-more');

test.describe('JOU-1 · le Journal met la dernière édition en tête', () => {
  test('JOU-1 · douze éditions sans suite', async ({ page }) => {
    await ouvrirLeJournal(page, { items: editions(0, 12), next_cursor: null });

    const une = page.getByTestId('une');
    await expect(une.getByRole('heading')).toHaveText('Édition du 2026-12-31');
    await expect(une.getByRole('link').first()).toHaveAttribute(
      'href',
      '/articles/morning-brief-2026-12-31',
    );
    expect(await precedentes(page)).toEqual(editions(1, 11).map(({ title }) => title));
    await expect(bouton(page)).toHaveCount(0);
  });

  test('JOU-1 · une ligne entière mène à son édition', async ({ page }) => {
    await ouvrirLeJournal(page, { items: editions(0, 3), next_cursor: null });
    await page.getByTestId('edition-precedente').first().locator('time').click();

    await expect(page).toHaveURL(/\/articles\/morning-brief-2026-12-30$/);
  });

  test('JOU-1 · la suite s’ajoute dessous', async ({ page }) => {
    await ouvrirLeJournal(
      page,
      { items: editions(0, 12), next_cursor: 'suite' },
      { items: editions(12, 3), next_cursor: null },
    );
    await bouton(page).click();

    await expect(bouton(page)).toHaveCount(0);
    expect(await precedentes(page)).toEqual(editions(1, 14).map(({ title }) => title));
  });

  test('JOU-1 · une suite en panne garde les éditions lues', async ({ page }) => {
    await ouvrirLeJournal(page, { items: editions(0, 12), next_cursor: 'suite' });
    await bouton(page).click();

    await expect(page.getByTestId('articles-load-more-error')).toBeVisible();
    expect(await precedentes(page)).toEqual(editions(1, 11).map(({ title }) => title));
    await expect(bouton(page)).toBeEnabled();
  });

  test('JOU-1 · aucune édition', async ({ page }) => {
    await ouvrirLeJournal(page, { items: [], next_cursor: null });

    await expect(page.getByText('La première édition arrive bientôt.')).toBeVisible();
  });

  test('JOU-1 · serveur en panne', async ({ page }) => {
    await ouvrirLeJournal(page, 'panne');

    await expect(page.getByText('Les articles seront disponibles dans un instant.')).toBeVisible();
  });
});
